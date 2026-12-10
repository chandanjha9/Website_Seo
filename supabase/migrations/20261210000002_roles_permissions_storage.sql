-- =====================================================================
-- Permissions catalogue, default roles, storage bucket + policies
-- =====================================================================

insert into public.permissions (key, module, description) values
  ('dashboard.view',        'dashboard',     'View the admin dashboard'),
  ('pages.view',            'pages',         'View pages, drafts and revisions'),
  ('pages.edit',            'pages',         'Create and edit pages and sections (drafts)'),
  ('pages.publish',         'pages',         'Publish page changes to the live site'),
  ('pages.delete',          'pages',         'Delete pages'),
  ('menus.manage',          'menus',         'Edit header, footer and legal menus'),
  ('media.manage',          'media',         'Upload, replace and delete media'),
  ('blog.view',             'blog',          'View all blog posts including drafts'),
  ('blog.edit',             'blog',          'Create and edit posts, categories, tags'),
  ('blog.publish',          'blog',          'Publish and schedule posts'),
  ('blog.delete',           'blog',          'Delete posts'),
  ('seo_tools.manage',      'seo_tools',     'Enable/disable and configure SEO tools'),
  ('seo_settings.manage',   'seo_settings',  'Edit default SEO settings'),
  ('offers.manage',         'offers',        'Create, edit and schedule offers'),
  ('inquiries.view',        'inquiries',     'View inquiries'),
  ('inquiries.edit',        'inquiries',     'Update status, assign, add notes'),
  ('inquiries.delete',      'inquiries',     'Delete inquiries'),
  ('inquiries.export',      'inquiries',     'Export inquiries to CSV'),
  ('clients.view',          'clients',       'View clients'),
  ('clients.edit',          'clients',       'Create and edit clients'),
  ('clients.delete',        'clients',       'Delete clients'),
  ('redirects.manage',      'redirects',     'Manage URL redirects'),
  ('whatsapp.manage',       'whatsapp',      'Edit WhatsApp settings'),
  ('social.manage',         'social',        'Edit social media links'),
  ('telegram.manage',       'telegram',      'Configure Telegram notifications'),
  ('notifications.manage',  'notifications', 'Notification settings and logs'),
  ('settings.manage',       'settings',      'Edit website settings, header, footer, branding'),
  ('maintenance.toggle',    'settings',      'Turn maintenance mode on/off'),
  ('users.manage',          'users',         'Create, edit, deactivate and delete users'),
  ('roles.manage',          'roles',         'Create roles and assign permissions'),
  ('activity.view',         'activity',      'View activity logs'),
  ('backup.manage',         'backup',        'Export backups')
on conflict (key) do nothing;

insert into public.roles (name, label, description, is_admin_role, is_system) values
  ('super_admin',    'Super Admin',    'Full access to everything. Cannot be deleted.', true,  true),
  ('admin',          'Admin',          'Full access except managing super admins.',      true,  true),
  ('content_editor', 'Content Editor', 'Pages, homepage, menus, media and blog drafts.', false, false),
  ('seo_manager',    'SEO Manager',    'SEO settings, tools, redirects and blog.',        false, false),
  ('sales',          'Sales',          'Inquiries and clients.',                          false, false),
  ('viewer',         'Viewer',         'Read-only dashboard access.',                     false, false)
on conflict (name) do nothing;

-- admin: every permission (super_admin is implicit-all in has_permission)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p where r.name in ('super_admin', 'admin')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r join public.permissions p on p.key = any(case r.name
  when 'content_editor' then array['dashboard.view','pages.view','pages.edit','menus.manage','media.manage','blog.view','blog.edit','offers.manage']
  when 'seo_manager'    then array['dashboard.view','pages.view','pages.edit','pages.publish','blog.view','blog.edit','blog.publish','seo_tools.manage','seo_settings.manage','redirects.manage','media.manage']
  when 'sales'          then array['dashboard.view','inquiries.view','inquiries.edit','inquiries.export','clients.view','clients.edit']
  when 'viewer'         then array['dashboard.view','pages.view','blog.view','inquiries.view','clients.view']
end)
where r.name in ('content_editor','seo_manager','sales','viewer')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- Storage: public "media" bucket (images only, 5 MB), private "private" bucket
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/png','image/jpeg','image/webp','image/avif','image/gif','image/svg+xml','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('private', 'private', false) on conflict (id) do nothing;

create policy "media: public read" on storage.objects for select to anon, authenticated using (bucket_id = 'media');
create policy "media: staff upload" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.has_permission('media.manage'));
create policy "media: staff update" on storage.objects for update to authenticated using (bucket_id = 'media' and public.has_permission('media.manage'));
create policy "media: staff delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.has_permission('media.manage'));
create policy "private: backup admins" on storage.objects for all to authenticated
  using (bucket_id = 'private' and public.has_permission('backup.manage'))
  with check (bucket_id = 'private' and public.has_permission('backup.manage'));
