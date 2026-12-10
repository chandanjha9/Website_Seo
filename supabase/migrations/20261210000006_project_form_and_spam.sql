-- New CMS section type: project_form (detailed "Let's discuss your project" lead form).
alter table public.page_sections drop constraint if exists page_sections_type_check;
alter table public.page_sections add constraint page_sections_type_check check (type in (
  'hero','stats','trust_strip','card_grid','pricing','pricing_table','process','testimonials','case_studies',
  'faq','cta','rich_text','tools','offers','blog_feed','contact_form','project_form'));

-- Inquiries auto-flagged as spam are stored (status 'rejected') so nothing is ever lost,
-- but they must not trigger Telegram alerts.
create or replace function public.enqueue_inquiry_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'rejected' then return new; end if;
  insert into public.notification_outbox (event, entity_id, channel, payload)
  select 'inquiry.created', new.id, ns.channel,
         jsonb_build_object('number', new.number, 'name', new.name, 'email', new.email, 'phone', new.phone,
                            'website', new.website, 'service', new.service, 'message', new.message,
                            'created_at', new.created_at)
  from public.notification_settings ns
  where ns.is_enabled and 'inquiry.created' = any(ns.events)
  on conflict do nothing;
  return new;
end $$;

alter table public.inquiries add column if not exists spam_reason text;
