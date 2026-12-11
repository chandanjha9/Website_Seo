-- New CMS section type: logo_carousel (client logo rows with a quote panel).
-- Only widens the allowed list; no rows are changed.
alter table public.page_sections drop constraint if exists page_sections_type_check;
alter table public.page_sections add constraint page_sections_type_check check (type in (
  'hero','stats','trust_strip','card_grid','pricing','pricing_table','process','testimonials','case_studies',
  'faq','cta','rich_text','tools','offers','blog_feed','contact_form','project_form','logo_carousel'));
