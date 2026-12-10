-- =====================================================================
-- Phase 6: integration secrets (Vault), notification outbox claiming,
-- redirect hit tracking, SEO tool rate limiting.
-- =====================================================================

-- ---------- Secrets in Supabase Vault (never readable by browsers) ----------
create or replace function public.set_integration_secret(p_name text, p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  if p_name not in ('telegram_bot_token') then raise exception 'Unknown secret'; end if;
  if not public.has_permission('telegram.manage') then raise exception 'Permission denied: telegram.manage'; end if;
  select id into sid from vault.secrets where name = p_name;
  if coalesce(p_value, '') = '' then
    if sid is not null then delete from vault.secrets where id = sid; end if;
    return;
  end if;
  if sid is null then
    perform vault.create_secret(p_value, p_name, 'Integration secret (set from admin panel)');
  else
    perform vault.update_secret(sid, p_value);
  end if;
end $$;

-- Status only (configured? when?) — the value itself is never returned to staff.
create or replace function public.integration_secret_status(p_name text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  if not public.has_permission('telegram.manage') then raise exception 'Permission denied'; end if;
  select updated_at into r from vault.secrets where name = p_name;
  return jsonb_build_object('configured', found, 'updated_at', r.updated_at);
end $$;

-- Server-side only (service role).
create or replace function public.get_integration_secret(p_name text)
returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_name limit 1;
$$;

revoke all on function public.set_integration_secret(text, text), public.integration_secret_status(text), public.get_integration_secret(text) from public, anon, authenticated;
grant execute on function public.set_integration_secret(text, text), public.integration_secret_status(text) to authenticated;
grant execute on function public.get_integration_secret(text) to service_role;

-- ---------- Notification outbox: atomic claiming (no duplicate sends) ----------
alter table public.notification_outbox drop constraint if exists notification_outbox_status_check;
alter table public.notification_outbox add constraint notification_outbox_status_check check (status in ('pending', 'processing', 'sent', 'failed'));
alter table public.notification_outbox add column if not exists claimed_at timestamptz;
alter table public.notification_outbox add column if not exists sent_at timestamptz;

create or replace function public.claim_notifications(p_limit int default 10)
returns setof public.notification_outbox language plpgsql security definer set search_path = '' as $$
begin
  -- Release rows stuck in "processing" (worker crashed) after 5 minutes.
  update public.notification_outbox set status = 'failed', last_error = coalesce(last_error, 'worker timeout')
   where status = 'processing' and claimed_at < now() - interval '5 minutes';

  return query
  update public.notification_outbox o
     set status = 'processing', claimed_at = now(), attempts = o.attempts + 1
   where o.id in (
     select id from public.notification_outbox
      where status in ('pending', 'failed') and next_attempt_at <= now() and attempts < 6
      order by created_at
      limit greatest(1, least(p_limit, 50))
      for update skip locked)
  returning o.*;
end $$;
revoke all on function public.claim_notifications(int) from public, anon, authenticated;
grant execute on function public.claim_notifications(int) to service_role;

-- Staff can re-queue failed notifications (resets the attempt counter).
create or replace function public.retry_failed_notifications()
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.has_permission('notifications.manage') and not public.has_permission('telegram.manage') then raise exception 'Permission denied'; end if;
  update public.notification_outbox set status = 'pending', attempts = 0, next_attempt_at = now() where status = 'failed';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.retry_failed_notifications() from public, anon;
grant execute on function public.retry_failed_notifications() to authenticated;

-- Telegram managers may read logs/outbox too.
create policy "outbox: telegram read" on public.notification_outbox for select to authenticated using (public.has_permission('telegram.manage'));
create policy "notification_logs: telegram read" on public.notification_logs for select to authenticated using (public.has_permission('telegram.manage'));
create policy "notification_settings: telegram manage" on public.notification_settings for all to authenticated
  using (public.has_permission('telegram.manage')) with check (public.has_permission('telegram.manage'));

-- ---------- Redirect hit tracking (called by the proxy with the anon key) ----------
create or replace function public.record_redirect_hit(p_source text)
returns void language sql security definer set search_path = '' as $$
  update public.redirects set hit_count = hit_count + 1, last_hit_at = now()
   where source_path = p_source and is_enabled;
$$;
revoke all on function public.record_redirect_hit(text) from public;
grant execute on function public.record_redirect_hit(text) to anon, authenticated;

-- Keep hit-count updates out of the redirect history and activity log.
drop trigger if exists redirects_activity on public.redirects;
create trigger redirects_activity after insert or delete or update of source_path, destination, status_code, is_enabled, notes
  on public.redirects for each row execute function public.log_activity();
drop trigger if exists redirects_updated on public.redirects;
create trigger redirects_updated before update of source_path, destination, status_code, is_enabled, notes
  on public.redirects for each row execute function public.set_updated_at();

-- ---------- SEO tool runs: per-IP daily usage (rate limiting) ----------
create index if not exists seo_audit_results_ip_day on public.seo_audit_results (ip_hash, tool_key, created_at desc);
