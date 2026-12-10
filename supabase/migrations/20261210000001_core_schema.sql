-- =====================================================================
-- RankVista SEO platform — core schema
-- Tables, constraints, indexes, helper functions, triggers and RLS.
-- See docs/ARCHITECTURE.md §5–§6.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Utility: updated_at trigger
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- =====================================================================
-- IDENTITY & ACCESS
-- =====================================================================
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name ~ '^[a-z][a-z0-9_]{1,40}$'),
  label text not null,
  description text,
  is_admin_role boolean not null default false,  -- may sign in via /control-panel-access
  is_system boolean not null default false,      -- cannot be deleted / renamed
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]+\.[a-z_]+$'),
  module text not null,
  description text
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);
create index on public.role_permissions (permission_id);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text,
  avatar_url text,
  role_id uuid references public.roles(id) on delete set null,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.profiles (role_id);
create unique index profiles_email_key on public.profiles (lower(email));

-- ---------------------------------------------------------------------
-- Authorization helpers (SECURITY DEFINER, fixed search_path)
-- ---------------------------------------------------------------------
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.is_active
  );
$$;

create or replace function public.has_permission(perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    left join public.role_permissions rp on rp.role_id = r.id
    left join public.permissions pm on pm.id = rp.permission_id
    where p.id = (select auth.uid())
      and p.is_active
      and (r.name = 'super_admin' or pm.key = perm)
  );
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.roles r on r.id = p.role_id
    where p.id = (select auth.uid()) and p.is_active and r.name = 'super_admin'
  );
$$;

-- Returns the caller's permission keys (used by the admin UI to build the sidebar).
create or replace function public.my_permissions()
returns setof text language sql stable security definer set search_path = '' as $$
  select pm.key
  from public.profiles p
  join public.roles r on r.id = p.role_id
  cross join public.permissions pm
  where p.id = (select auth.uid()) and p.is_active
    and (r.name = 'super_admin'
         or exists (select 1 from public.role_permissions rp where rp.role_id = r.id and rp.permission_id = pm.id));
$$;

revoke all on function public.is_staff(), public.has_permission(text), public.is_super_admin(), public.my_permissions() from public, anon;
grant execute on function public.is_staff(), public.has_permission(text), public.is_super_admin(), public.my_permissions() to authenticated;

-- Profiles: block privilege escalation & protect the last super admin.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  super_role uuid;
begin
  -- Service role (server-side admin API) bypasses these checks.
  if (select auth.role()) = 'service_role' then return new; end if;

  if (new.role_id is distinct from old.role_id or new.is_active is distinct from old.is_active or new.email is distinct from old.email)
     and not public.has_permission('users.manage') then
    raise exception 'Not allowed to change role, status or email';
  end if;

  select id into super_role from public.roles where name = 'super_admin';
  if old.role_id = super_role and (new.role_id is distinct from super_role or not new.is_active) then
    if not public.is_super_admin() then
      raise exception 'Only a super admin can change another super admin';
    end if;
    if (select count(*) from public.profiles where role_id = super_role and is_active and id <> old.id) = 0 then
      raise exception 'Cannot remove the last active super admin';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger roles_updated before update on public.roles
  for each row execute function public.set_updated_at();

create or replace function public.guard_role_delete()
returns trigger language plpgsql as $$
begin
  if old.is_system then raise exception 'System roles cannot be deleted'; end if;
  return old;
end $$;
create trigger roles_guard_delete before delete on public.roles
  for each row execute function public.guard_role_delete();

-- =====================================================================
-- SITE CONTENT
-- =====================================================================
create table public.website_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);
create trigger website_settings_updated before update on public.website_settings
  for each row execute function public.set_updated_at();

create table public.navigation_menus (
  id uuid primary key default gen_random_uuid(),
  location text not null unique check (location in ('header', 'footer', 'legal')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger navigation_menus_updated before update on public.navigation_menus
  for each row execute function public.set_updated_at();

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('facebook','instagram','linkedin','youtube','x','pinterest','telegram','custom')),
  label text not null,
  url text not null check (url ~* '^https?://'),
  show_in text[] not null default array['footer'],
  is_enabled boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger social_links_updated before update on public.social_links
  for each row execute function public.set_updated_at();

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'media',
  path text not null unique,
  url text not null,
  alt_text text not null default '',
  title text,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  width int,
  height int,
  folder text not null default 'general',
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.media_assets (folder, created_at desc);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique check (slug = '' or slug ~ '^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*$'),
  template text not null default 'default' check (template in ('home','default','service','package','industry','legal','landing')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  is_enabled boolean not null default true,
  disabled_behavior text not null default '404' check (disabled_behavior in ('404','redirect')),
  disabled_redirect_url text,
  banner jsonb,
  meta_title text,
  meta_description text,
  canonical_url text,
  og_image text,
  robots text not null default 'index' check (robots in ('index','noindex')),
  sort_order int not null default 0,
  published_at timestamptz,
  -- Working copy {page fields + sections[]} while editing; NULL = no unpublished changes.
  draft jsonb,
  draft_updated_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pages_disabled_redirect check (disabled_behavior = '404' or disabled_redirect_url is not null)
);
create index on public.pages (status, is_enabled);
create trigger pages_updated before update on public.pages
  for each row execute function public.set_updated_at();

create table public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  type text not null check (type in ('hero','stats','trust_strip','card_grid','pricing','pricing_table','process','testimonials','case_studies','faq','cta','rich_text','tools','offers','blog_feed','contact_form')),
  data jsonb not null default '{}'::jsonb,
  style jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.page_sections (page_id, sort_order);
create trigger page_sections_updated before update on public.page_sections
  for each row execute function public.set_updated_at();

create table public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  snapshot jsonb not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.content_revisions (entity_type, entity_id, created_at desc);

-- =====================================================================
-- BLOG
-- =====================================================================
create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.blog_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create table public.blogs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text not null default '',
  content_html text not null default '',
  featured_image jsonb,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default '',
  author_role text,
  category_id uuid references public.blog_categories(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','scheduled','published')),
  published_at timestamptz,
  is_featured boolean not null default false,
  seo_title text,
  meta_description text,
  canonical_url text,
  related_ids uuid[] not null default '{}',
  reading_minutes int not null default 1 check (reading_minutes > 0),
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(excerpt, '')), 'B') ||
    setweight(to_tsvector('english', regexp_replace(coalesce(content_html, ''), '<[^>]+>', ' ', 'g')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blogs_published_has_date check (status = 'draft' or published_at is not null)
);
create index on public.blogs (status, published_at desc);
create index on public.blogs (category_id);
create index blogs_search_idx on public.blogs using gin (search_vector);
create trigger blogs_updated before update on public.blogs
  for each row execute function public.set_updated_at();

create table public.blog_post_tags (
  blog_id uuid not null references public.blogs(id) on delete cascade,
  tag_id uuid not null references public.blog_tags(id) on delete cascade,
  primary key (blog_id, tag_id)
);
create index on public.blog_post_tags (tag_id);

-- =====================================================================
-- MARKETING
-- =====================================================================
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  banner jsonb,
  cta jsonb,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_active boolean not null default true,
  placement text not null default 'homepage_section' check (placement in ('top_bar','homepage_section','hero_banner')),
  priority int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_window check (ends_at > starts_at)
);
create index on public.offers (is_active, starts_at, ends_at);
create trigger offers_updated before update on public.offers
  for each row execute function public.set_updated_at();

-- =====================================================================
-- REDIRECTS
-- =====================================================================
create or replace function public.normalize_path(p text)
returns text language sql immutable as $$
  select case
    when n = '/' then '/'
    else regexp_replace(n, '/+$', '')
  end
  from (
    select lower('/' || regexp_replace(regexp_replace(split_part(split_part(
      regexp_replace(p, '^https?://[^/]+', '', 'i'), '?', 1), '#', 1), '^/+', ''), '/{2,}', '/', 'g')) as n
  ) s;
$$;

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  source_path text not null unique,
  destination text not null check (destination ~ '^/[^/]' or destination = '/' or destination ~* '^https?://'),
  status_code int not null default 301 check (status_code in (301, 302)),
  is_enabled boolean not null default true,
  hit_count bigint not null default 0,
  last_hit_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger redirects_updated before update on public.redirects
  for each row execute function public.set_updated_at();

-- Normalise source, block self-redirects, home redirects and loops (max 10 hops).
create or replace function public.validate_redirect()
returns trigger language plpgsql as $$
declare
  cur text;
  hops int := 0;
  seen text[];
  nxt text;
begin
  new.source_path := public.normalize_path(new.source_path);
  if new.source_path = '/' then raise exception 'The homepage cannot be redirected'; end if;
  if new.destination like '/%' and public.normalize_path(new.destination) = new.source_path then
    raise exception 'A URL cannot redirect to itself';
  end if;
  if not new.is_enabled or new.destination !~ '^/' then return new; end if;

  seen := array[new.source_path];
  cur := public.normalize_path(new.destination);
  while cur is not null and hops < 10 loop
    if cur = any(seen) then raise exception 'This redirect would create a loop'; end if;
    seen := seen || cur;
    select r.destination into nxt from public.redirects r
      where r.source_path = cur and r.is_enabled and r.id <> new.id;
    cur := case when nxt like '/%' then public.normalize_path(nxt) else null end;
    nxt := null;
    hops := hops + 1;
  end loop;
  if cur is not null then raise exception 'Redirect chain is too long'; end if;
  return new;
end $$;
create trigger redirects_validate before insert or update on public.redirects
  for each row execute function public.validate_redirect();

create table public.redirect_history (
  id uuid primary key default gen_random_uuid(),
  redirect_id uuid,
  action text not null check (action in ('created','updated','deleted')),
  before jsonb,
  after jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.redirect_history (redirect_id, created_at desc);

create or replace function public.log_redirect_history()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.redirect_history (redirect_id, action, before, after, actor_id)
  values (
    coalesce(new.id, old.id),
    case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end,
    case when tg_op <> 'INSERT' then to_jsonb(old) - 'hit_count' - 'last_hit_at' end,
    case when tg_op <> 'DELETE' then to_jsonb(new) - 'hit_count' - 'last_hit_at' end,
    (select auth.uid())
  );
  return coalesce(new, old);
end $$;
create trigger redirects_history after insert or delete or update of source_path, destination, status_code, is_enabled, notes
  on public.redirects for each row execute function public.log_redirect_history();

-- =====================================================================
-- CRM
-- =====================================================================
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text,
  phone text,
  website_url text,
  project_details text,
  services text[] not null default '{}',
  status text not null default 'lead' check (status in ('lead','active','paused','completed','churned')),
  notes text,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.clients (status, created_at desc);
create index on public.clients (lower(name));
create trigger clients_updated before update on public.clients
  for each row execute function public.set_updated_at();

create sequence public.inquiry_number_seq start 1001;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  number bigint not null unique default nextval('public.inquiry_number_seq'),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) <= 200),
  phone text,
  website text,
  service text,
  message text not null check (char_length(message) between 10 and 5000),
  source_page text,
  status text not null default 'new' check (status in ('new','contacted','in_progress','converted','rejected')),
  assigned_to uuid references public.profiles(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.inquiries (status, created_at desc);
create index on public.inquiries (assigned_to);
create trigger inquiries_updated before update on public.inquiries
  for each row execute function public.set_updated_at();

create table public.inquiry_notes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index on public.inquiry_notes (inquiry_id, created_at);

-- =====================================================================
-- SEO
-- =====================================================================
create table public.seo_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger seo_settings_updated before update on public.seo_settings
  for each row execute function public.set_updated_at();

create table public.seo_tools (
  key text primary key check (key ~ '^[a-z0-9-]+$'),
  slug text not null unique,
  name text not null,
  short_description text not null default '',
  description text not null default '',
  icon text not null default 'search',
  category text not null check (category in ('content','technical','keywords','links','ai','performance')),
  availability text not null check (availability in ('ready','server','requires_api')),
  provider text,
  is_enabled boolean not null default true,
  daily_limit int not null default 50 check (daily_limit >= 0),
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger seo_tools_updated before update on public.seo_tools
  for each row execute function public.set_updated_at();

create table public.seo_projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text not null,
  client_id uuid references public.clients(id) on delete set null,
  tracked_keywords jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.seo_audit_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.seo_projects(id) on delete cascade,
  tool_key text not null references public.seo_tools(key) on delete cascade,
  input jsonb not null,
  result jsonb not null,
  score int check (score between 0 and 100),
  ip_hash text,
  duration_ms int,
  created_at timestamptz not null default now()
);
create index on public.seo_audit_results (tool_key, created_at desc);

-- =====================================================================
-- NOTIFICATIONS & OPS
-- =====================================================================
create table public.notification_settings (
  channel text primary key check (channel in ('telegram','email')),
  is_enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,   -- non-secret: chat_id, template … (bot token lives in Vault)
  events text[] not null default array['inquiry.created'],
  updated_at timestamptz not null default now()
);

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  entity_id uuid not null,
  channel text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  unique (event, entity_id, channel)   -- one notification per inquiry per channel
);
create index on public.notification_outbox (status, next_attempt_at);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  outbox_id uuid references public.notification_outbox(id) on delete set null,
  channel text not null,
  success boolean not null,
  response_code int,
  error text,
  created_at timestamptz not null default now()
);

-- New inquiry → outbox row in the same transaction (inquiry never lost if Telegram is down).
create or replace function public.enqueue_inquiry_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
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
create trigger inquiries_notify after insert on public.inquiries
  for each row execute function public.enqueue_inquiry_notification();

create table public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text,
  diff jsonb,
  created_at timestamptz not null default now()
);
create index on public.activity_logs (created_at desc);
create index on public.activity_logs (entity_type, entity_id);

-- Generic audit trigger for admin-managed tables.
create or replace function public.log_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := to_jsonb(coalesce(new, old));
  label text := coalesce(rec->>'title', rec->>'name', rec->>'source_path', rec->>'key', rec->>'location', rec->>'email', rec->>'platform');
begin
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary, diff)
  values (
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(rec->>'id', rec->>'key', rec->>'channel'),
    label,
    case when tg_op = 'UPDATE' then
      (select jsonb_object_agg(k, jsonb_build_object('from', to_jsonb(old)->k, 'to', to_jsonb(new)->k))
       from jsonb_object_keys(to_jsonb(new)) k
       where k not in ('updated_at','draft','draft_updated_at','search_vector','content_html','data')
         and to_jsonb(old)->k is distinct from to_jsonb(new)->k)
    end
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['pages','blogs','offers','redirects','clients','inquiries','website_settings','navigation_menus',
                           'social_links','profiles','roles','seo_tools','seo_settings','notification_settings','media_assets',
                           'blog_categories','blog_tags'] loop
    execute format('create trigger %I_activity after insert or update or delete on public.%I for each row execute function public.log_activity()', t, t);
  end loop;
end $$;

-- =====================================================================
-- PAGE PUBLISHING (atomic: draft snapshot → live rows + revision)
-- =====================================================================
create or replace function public.publish_page(p_page_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  d jsonb;
  s jsonb;
  i int := 0;
begin
  if not public.has_permission('pages.publish') then raise exception 'Permission denied: pages.publish'; end if;

  -- Save current live version as a revision first.
  insert into public.content_revisions (entity_type, entity_id, snapshot, note, created_by)
  select 'page', p.id,
         to_jsonb(p) - 'draft' || jsonb_build_object('sections', coalesce((
           select jsonb_agg(to_jsonb(ps) order by ps.sort_order) from public.page_sections ps where ps.page_id = p.id), '[]'::jsonb)),
         'Before publish', (select auth.uid())
  from public.pages p where p.id = p_page_id;

  select draft into d from public.pages where id = p_page_id for update;
  if d is not null then
    update public.pages set
      title = coalesce(d->>'title', title),
      slug = coalesce(d->>'slug', slug),
      template = coalesce(d->>'template', template),
      is_enabled = coalesce((d->>'is_enabled')::boolean, is_enabled),
      disabled_behavior = coalesce(d->>'disabled_behavior', disabled_behavior),
      disabled_redirect_url = nullif(d->>'disabled_redirect_url', ''),
      banner = d->'banner',
      meta_title = nullif(d->>'meta_title', ''),
      meta_description = nullif(d->>'meta_description', ''),
      canonical_url = nullif(d->>'canonical_url', ''),
      og_image = nullif(d->>'og_image', ''),
      robots = coalesce(d->>'robots', robots),
      updated_by = (select auth.uid())
    where id = p_page_id;

    if d ? 'sections' then
      delete from public.page_sections where page_id = p_page_id;
      for s in select * from jsonb_array_elements(d->'sections') loop
        i := i + 1;
        insert into public.page_sections (page_id, type, data, style, is_enabled, sort_order)
        values (p_page_id, s->>'type', coalesce(s->'data', '{}'::jsonb), coalesce(s->'style', '{}'::jsonb),
                coalesce((s->>'is_enabled')::boolean, true), i);
      end loop;
    end if;
  end if;

  update public.pages
     set status = 'published', published_at = coalesce(published_at, now()), draft = null, draft_updated_at = null
   where id = p_page_id;
end $$;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.website_settings enable row level security;
alter table public.navigation_menus enable row level security;
alter table public.social_links enable row level security;
alter table public.media_assets enable row level security;
alter table public.pages enable row level security;
alter table public.page_sections enable row level security;
alter table public.content_revisions enable row level security;
alter table public.blog_categories enable row level security;
alter table public.blog_tags enable row level security;
alter table public.blogs enable row level security;
alter table public.blog_post_tags enable row level security;
alter table public.offers enable row level security;
alter table public.redirects enable row level security;
alter table public.redirect_history enable row level security;
alter table public.clients enable row level security;
alter table public.inquiries enable row level security;
alter table public.inquiry_notes enable row level security;
alter table public.seo_settings enable row level security;
alter table public.seo_tools enable row level security;
alter table public.seo_projects enable row level security;
alter table public.seo_audit_results enable row level security;
alter table public.notification_settings enable row level security;
alter table public.notification_outbox enable row level security;
alter table public.notification_logs enable row level security;
alter table public.activity_logs enable row level security;

-- Identity
create policy "roles: staff read" on public.roles for select to authenticated using (public.is_staff());
create policy "roles: manage" on public.roles for all to authenticated using (public.has_permission('roles.manage')) with check (public.has_permission('roles.manage'));
create policy "permissions: staff read" on public.permissions for select to authenticated using (public.is_staff());
create policy "role_permissions: staff read" on public.role_permissions for select to authenticated using (public.is_staff());
create policy "role_permissions: manage" on public.role_permissions for all to authenticated using (public.has_permission('roles.manage')) with check (public.has_permission('roles.manage'));
create policy "profiles: read own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles: staff directory" on public.profiles for select to authenticated using (public.is_staff());
create policy "profiles: update own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles: manage" on public.profiles for update to authenticated using (public.has_permission('users.manage')) with check (public.has_permission('users.manage'));

-- Public-readable content (only published / enabled data)
create policy "settings: public read" on public.website_settings for select to anon, authenticated using (is_public or public.is_staff());
create policy "settings: manage" on public.website_settings for all to authenticated using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
create policy "menus: public read" on public.navigation_menus for select to anon, authenticated using (is_enabled or public.is_staff());
create policy "menus: manage" on public.navigation_menus for all to authenticated using (public.has_permission('menus.manage')) with check (public.has_permission('menus.manage'));
create policy "social: public read" on public.social_links for select to anon, authenticated using (is_enabled or public.is_staff());
create policy "social: manage" on public.social_links for all to authenticated using (public.has_permission('social.manage')) with check (public.has_permission('social.manage'));
create policy "media: public read" on public.media_assets for select to anon, authenticated using (true);
create policy "media: manage" on public.media_assets for all to authenticated using (public.has_permission('media.manage')) with check (public.has_permission('media.manage'));

-- Pages: anon sees published rows; the draft column is hidden from anon by column grants below.
create policy "pages: public read" on public.pages for select to anon, authenticated using (status = 'published' or public.has_permission('pages.view'));
create policy "pages: create" on public.pages for insert to authenticated with check (public.has_permission('pages.edit'));
create policy "pages: update" on public.pages for update to authenticated using (public.has_permission('pages.edit')) with check (public.has_permission('pages.edit'));
create policy "pages: delete" on public.pages for delete to authenticated using (public.has_permission('pages.delete'));
create policy "sections: public read" on public.page_sections for select to anon, authenticated
  using (exists (select 1 from public.pages p where p.id = page_id and p.status = 'published') or public.has_permission('pages.view'));
create policy "sections: manage" on public.page_sections for all to authenticated using (public.has_permission('pages.publish')) with check (public.has_permission('pages.publish'));
create policy "revisions: read" on public.content_revisions for select to authenticated using (public.has_permission('pages.view'));
create policy "revisions: insert" on public.content_revisions for insert to authenticated with check (public.is_staff());

-- Blog
create policy "categories: public read" on public.blog_categories for select to anon, authenticated using (true);
create policy "categories: manage" on public.blog_categories for all to authenticated using (public.has_permission('blog.edit')) with check (public.has_permission('blog.edit'));
create policy "tags: public read" on public.blog_tags for select to anon, authenticated using (true);
create policy "tags: manage" on public.blog_tags for all to authenticated using (public.has_permission('blog.edit')) with check (public.has_permission('blog.edit'));
create policy "blogs: public read" on public.blogs for select to anon, authenticated
  using ((status in ('published','scheduled') and published_at <= now()) or public.has_permission('blog.view'));
create policy "blogs: create" on public.blogs for insert to authenticated
  with check (public.has_permission('blog.edit') and (status = 'draft' or public.has_permission('blog.publish')));
create policy "blogs: update" on public.blogs for update to authenticated using (public.has_permission('blog.edit'))
  with check (public.has_permission('blog.edit') and (status = 'draft' or public.has_permission('blog.publish')));
create policy "blogs: delete" on public.blogs for delete to authenticated using (public.has_permission('blog.delete'));
create policy "post_tags: public read" on public.blog_post_tags for select to anon, authenticated using (true);
create policy "post_tags: manage" on public.blog_post_tags for all to authenticated using (public.has_permission('blog.edit')) with check (public.has_permission('blog.edit'));

-- Offers
create policy "offers: public read" on public.offers for select to anon, authenticated
  using ((is_active and starts_at <= now() and ends_at > now()) or public.has_permission('offers.manage'));
create policy "offers: manage" on public.offers for all to authenticated using (public.has_permission('offers.manage')) with check (public.has_permission('offers.manage'));

-- Redirects: anon may read enabled rules (needed by the proxy's route index; contains no private data)
create policy "redirects: public read enabled" on public.redirects for select to anon, authenticated using (is_enabled or public.has_permission('redirects.manage'));
create policy "redirects: manage" on public.redirects for all to authenticated using (public.has_permission('redirects.manage')) with check (public.has_permission('redirects.manage'));
create policy "redirect_history: read" on public.redirect_history for select to authenticated using (public.has_permission('redirects.manage'));

-- CRM (never public)
create policy "clients: read" on public.clients for select to authenticated using (public.has_permission('clients.view'));
create policy "clients: write" on public.clients for insert to authenticated with check (public.has_permission('clients.edit'));
create policy "clients: update" on public.clients for update to authenticated using (public.has_permission('clients.edit')) with check (public.has_permission('clients.edit'));
create policy "clients: delete" on public.clients for delete to authenticated using (public.has_permission('clients.delete'));
-- Inquiries: no anon policy at all — public submissions go through a server-side insert (service role).
create policy "inquiries: read" on public.inquiries for select to authenticated using (public.has_permission('inquiries.view'));
create policy "inquiries: update" on public.inquiries for update to authenticated using (public.has_permission('inquiries.edit')) with check (public.has_permission('inquiries.edit'));
create policy "inquiries: delete" on public.inquiries for delete to authenticated using (public.has_permission('inquiries.delete'));
create policy "inquiry_notes: read" on public.inquiry_notes for select to authenticated using (public.has_permission('inquiries.view'));
create policy "inquiry_notes: add" on public.inquiry_notes for insert to authenticated with check (public.has_permission('inquiries.edit') and author_id = (select auth.uid()));
create policy "inquiry_notes: delete own" on public.inquiry_notes for delete to authenticated using (author_id = (select auth.uid()) or public.has_permission('inquiries.delete'));

-- SEO
create policy "seo_settings: public read" on public.seo_settings for select to anon, authenticated using (true);
create policy "seo_settings: manage" on public.seo_settings for all to authenticated using (public.has_permission('seo_settings.manage')) with check (public.has_permission('seo_settings.manage'));
create policy "seo_tools: public read" on public.seo_tools for select to anon, authenticated using (is_enabled or public.is_staff());
create policy "seo_tools: manage" on public.seo_tools for all to authenticated using (public.has_permission('seo_tools.manage')) with check (public.has_permission('seo_tools.manage'));
create policy "seo_projects: staff" on public.seo_projects for all to authenticated using (public.has_permission('seo_tools.manage')) with check (public.has_permission('seo_tools.manage'));
create policy "audit_results: staff read" on public.seo_audit_results for select to authenticated using (public.has_permission('seo_tools.manage'));

-- Notifications & logs (staff only)
create policy "notification_settings: read" on public.notification_settings for select to authenticated using (public.has_permission('notifications.manage'));
create policy "notification_settings: manage" on public.notification_settings for all to authenticated using (public.has_permission('notifications.manage')) with check (public.has_permission('notifications.manage'));
create policy "outbox: read" on public.notification_outbox for select to authenticated using (public.has_permission('notifications.manage'));
create policy "notification_logs: read" on public.notification_logs for select to authenticated using (public.has_permission('notifications.manage'));
create policy "activity: read" on public.activity_logs for select to authenticated using (public.has_permission('activity.view'));

-- Hide the pages.draft working copy from anonymous visitors (column-level).
revoke select on public.pages from anon;
grant select (id, title, slug, template, status, is_enabled, disabled_behavior, disabled_redirect_url, banner, meta_title,
              meta_description, canonical_url, og_image, robots, sort_order, published_at, created_at, updated_at)
  on public.pages to anon;
-- Hide internal fields of blogs from anon.
revoke select on public.blogs from anon;
grant select (id, title, slug, excerpt, content_html, featured_image, author_name, author_role, category_id, status,
              published_at, is_featured, seo_title, meta_description, canonical_url, related_ids, reading_minutes, search_vector)
  on public.blogs to anon;
