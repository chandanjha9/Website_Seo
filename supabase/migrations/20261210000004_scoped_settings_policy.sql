-- Each website_settings key is writable with its own module permission.
create or replace function public.can_manage_setting(k text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case k
    when 'whatsapp' then public.has_permission('whatsapp.manage')
    when 'maintenance' then public.has_permission('maintenance.toggle')
    when 'seo_defaults' then public.has_permission('seo_settings.manage')
    else public.has_permission('settings.manage')
  end;
$$;
revoke all on function public.can_manage_setting(text) from public, anon;
grant execute on function public.can_manage_setting(text) to authenticated;

drop policy if exists "settings: manage" on public.website_settings;
create policy "settings: manage by key" on public.website_settings for all to authenticated
  using (public.can_manage_setting(key)) with check (public.can_manage_setting(key));

-- Server actions record explicit audit entries (e.g. role permission changes) as the signed-in user.
create policy "activity: staff insert own" on public.activity_logs for insert to authenticated
  with check (public.is_staff() and actor_id = (select auth.uid()));
