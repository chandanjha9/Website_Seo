# Phase 2: Project Architecture

Status: **Draft for approval** · 2026-12-10

## 1. Existing project analysis
- The folder contains only `reference` (the reference HTML), `DEVELOPMENT_PROGRESS.md` and `docs/`. There is no existing code, so nothing has to be migrated or preserved.
- Local tooling is available: Node 24.15, npm 11.12, git 2.56, Supabase CLI 3.5 (via npx), Docker 29.9 (for local Supabase).

## 2. Recommended architecture

```
Visitor ──► Vercel (Next.js App Router, SSR/ISR)
              │  middleware: redirects · maintenance · admin guard · session refresh
              │
              ├──► Supabase Postgres (RLS)   ◄── admin panel (same Next.js app, /admin)
              ├──► Supabase Storage (media)
              ├──► Supabase Realtime (live refresh on publish)
              └──► Supabase Edge Functions
                     admin-users · submit-inquiry · process-notifications
                     telegram-test · export-backup
              External APIs (server-side only): Telegram · PageSpeed · SEO data provider · LLM
```

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (latest stable, App Router) + TypeScript** | SSR/ISR keeps every page crawlable, which matters for an SEO company. Middleware handles redirects and maintenance mode. One codebase covers the public site and the admin panel. |
| Styling | **Tailwind CSS** with CSS variables | The reference colors become tokens. The admin can change the colors live because the variables are injected from `website_settings`. |
| UI (admin) | shadcn/ui-style components (Radix), TanStack Table, React Hook Form + Zod | An accessible, professional SaaS admin with shared form validation. |
| Rich text | Tiptap editor, sanitized HTML output | Blog and page content. |
| Backend | **Supabase**: Postgres, Auth, Storage, Realtime, Edge Functions | As specified. |
| Hosting | **Vercel** for Next.js, **Supabase Cloud** for the backend | No redeploy is needed for content changes. Redeploys happen only for code changes. |
| Dev | Local Supabase in Docker, migrations through the Supabase CLI | Every schema change is a versioned SQL migration. |

## 3. Folder structure

```
/app
  /(public)                 public site: layout = header + footer + WhatsApp float
    page.tsx                homepage (sections rendered from DB)
    [...slug]/page.tsx      CMS pages (about, services/*, packages/*, industries/*, legal)
    blog/ …                 listing, [slug], category/[slug], tag/[slug], search
    tools/ …                hub + /tools/[tool]
    case-studies/ …
    contact, free-consultation, free-audit
  /(auth)
    control-panel-access/   admin login (noindex, not linked anywhere)
    staff-access/           staff login (noindex, not linked anywhere)
  /admin/…                  protected admin app (24 modules)
  /maintenance, not-found.tsx
  /api
    revalidate/             secret-protected cache invalidation
    preview/                enter/exit draft mode
    tools/[tool]/           server-side SEO tool handlers
  sitemap.ts, robots.ts     generated from the DB
/components  /public  /admin  /ui  /sections (one component per section type)
/lib         supabase/ (server, browser, middleware clients) · content/ · seo/ · tools/ · validation/
/supabase    migrations/ · functions/ · seed.sql · config.toml
/docs
middleware.ts
```

## 4. Authentication and authorization

**Rules**
- There is no public sign-up. `enable_signup = false` is set in the Supabase Auth config, so the public API cannot create accounts either.
- The public site has no login or register links anywhere.
- `/control-panel-access` (admin) and `/staff-access` (staff) are hidden routes. They carry `noindex`, are disallowed in robots.txt, and are never linked.
- Login uses email + password through Supabase Auth. Sessions are stored in httpOnly cookies via `@supabase/ssr`, and middleware refreshes them.
- Optional (recommended): TOTP two-factor authentication for admin accounts, using Supabase MFA.

**Login flow**
1. The user signs in on a hidden route. The server checks that `profiles.is_active = true`. The admin route accepts only roles flagged `is_admin_role`, and the staff route accepts all other active roles.
2. The user is redirected to `/admin`. The sidebar shows only the modules the user has permission for.
3. Every admin page and server action checks the permission again on the server, and RLS enforces it a second time in the database.

**User management.** Creating, deleting and resetting users needs the service-role key, so it runs in the Edge Function `admin-users`:
- It verifies the caller's JWT, then checks `has_permission('users.manage')`.
- It handles create, update, deactivate (Auth ban plus `is_active = false`), delete, password reset, and role assignment.
- The service-role key exists only in Edge Function secrets and the Vercel server environment. It never reaches the browser.

**Roles** (seeded, editable; super_admin is locked)

| Role | Access |
|---|---|
| super_admin | Everything, including roles, backups and users. Cannot be deleted. |
| admin | Everything except editing super_admin |
| content_editor | Pages, homepage, sections, menus, media, blog (no publish unless granted) |
| seo_manager | SEO settings, SEO tools, redirects, meta |
| sales | Inquiries, clients |
| viewer | Read-only dashboard |

**Permission keys** follow the pattern `module.action`. Examples: `pages.view`, `pages.edit`, `pages.publish`, `pages.delete`, `blog.publish`, `inquiries.assign`, `inquiries.export`, `clients.view`, `redirects.manage`, `settings.manage`, `maintenance.toggle`, `users.manage`, `roles.manage`, `backup.manage`, `activity.view`. There are about 60 keys covering all 24 modules.

## 5. Database schema

All tables have `id uuid pk default gen_random_uuid()`, `created_at`, and `updated_at` (set by a trigger). Content tables also have `created_by` and `updated_by` referencing `profiles`.

### Identity and access
| Table | Key columns |
|---|---|
| `profiles` | id = auth.users.id (FK, cascade), full_name, email, phone, avatar_url, role_id → roles, is_active, last_login_at |
| `roles` | name (unique), description, is_admin_role, is_system (locked) |
| `permissions` | key (unique, e.g. `pages.edit`), module, description |
| `role_permissions` | role_id → roles, permission_id → permissions, PK(role_id, permission_id) |

### Site content
| Table | Key columns |
|---|---|
| `website_settings` | key (unique: general, branding, contact, seo_defaults, analytics, maintenance, whatsapp, error_pages), value jsonb, is_public |
| `pages` | title, slug (unique), parent_id, template (default / service / package / industry / legal / landing), status (draft / published / archived), is_enabled, disabled_behavior (404 / redirect), disabled_redirect_url, banner_media_id, meta_title, meta_description, canonical_url, og_image_id, robots (index/noindex), sort_order, published_at |
| `page_sections` | page_id → pages, type (hero / stats / services / pricing / tools / testimonials / faq / cta / offers / blog_feed / logos / rich_text / process / …), data jsonb (published), draft_data jsonb, is_enabled, sort_order, style jsonb (background, color variant) |
| `content_revisions` | entity_type, entity_id, snapshot jsonb, created_by. Used for rollback after a publish. |
| `navigation_menus` | location (header / footer_col_1..n / utility / legal), items jsonb (tree: label, url, page_id, children, open_new_tab), is_enabled |
| `media_assets` | bucket, path (unique), url, alt_text, title, mime_type, size_bytes, width, height, folder |
| `testimonials`, `faqs`, `case_studies` | Reusable content blocks referenced by sections (additions to the spec) |

### Blog
| Table | Key columns |
|---|---|
| `blogs` | title, slug (unique), excerpt, content (sanitized HTML), featured_image_id, author_id → profiles, author_display jsonb, category_id, status (draft / scheduled / published), published_at, is_featured, seo_title, meta_description, canonical_url, og_image_id, search_vector tsvector (GIN index) |
| `blog_categories` | name, slug (unique), description |
| `blog_tags` + `blog_post_tags` | tag (name, slug) and the M:N join |
| `blog_related` | blog_id, related_id (manual related posts; falls back to tag/category overlap) |

### Marketing
| Table | Key columns |
|---|---|
| `offers` | title, description, banner_media_id, cta_label, cta_url, starts_at, ends_at, is_active, placement (hero_banner / top_bar / homepage_section / popup_none), priority, CHECK (ends_at > starts_at) |
| `social_links` | platform (enum plus custom), label, url, icon, show_in (header / footer / contact), is_enabled, sort_order |

### Redirects
| Table | Key columns |
|---|---|
| `redirects` | source_path (unique, normalized), destination (path or https URL), status_code CHECK IN (301, 302), is_enabled, hit_count, last_hit_at, notes |
| `redirect_history` | redirect_id, action (created / updated / disabled / deleted), before jsonb, after jsonb, actor |

### CRM
| Table | Key columns |
|---|---|
| `clients` | name, company, email, phone, website_url, project_details, services text[], status (lead / active / paused / completed / churned), notes, assigned_to |
| `inquiries` | name, email, phone, website, service, message, source_page, status (new / contacted / in_progress / converted / rejected), assigned_to → profiles, client_id → clients, ip_hash, user_agent, utm jsonb |
| `inquiry_notes` | inquiry_id → inquiries (cascade), author_id, body |

### SEO
| Table | Key columns |
|---|---|
| `seo_settings` | default title template, default meta, default OG image, organization schema jsonb, robots_txt override, GSC verification, sitemap options |
| `seo_tools` | key (unique), name, slug, description, is_enabled, provider, requires_api (bool), daily_limit, sort_order, seo meta |
| `seo_projects` | name, domain, client_id, tracked_keywords jsonb (for rank tracking) |
| `seo_audit_results` | project_id (nullable), tool_key, input jsonb, result jsonb, score, ip_hash, duration_ms |
| `tool_usage` | tool_key, ip_hash, day, count. Used for rate limiting. |

### Notifications and ops
| Table | Key columns |
|---|---|
| `notification_settings` | channel (telegram / email), is_enabled, chat_id, events text[], template. **The bot token is in Supabase Vault, not in this table.** |
| `notification_outbox` | event, entity_id, channel, payload, status (pending / sent / failed), attempts, next_attempt_at, UNIQUE(event, entity_id, channel) so each inquiry triggers only one notification |
| `notification_logs` | outbox_id, channel, success, response_code, error, sent_at |
| `activity_logs` | actor_id, action, entity_type, entity_id, diff jsonb, ip, created_at. Append-only. |

**Indexes.** Every slug and FK is indexed. Also indexed: `(status, published_at)` on blogs, `(is_active, starts_at, ends_at)` on offers, `source_path` on redirects, `(status, created_at)` on inquiries, GIN on blog search, and `(page_id, sort_order)` on sections.

## 6. Row Level Security
RLS is enabled on **every** table. Two helper functions are SECURITY DEFINER with a fixed `search_path`:
- `is_staff()`: true for an active profile
- `has_permission(key text)`: true when the active profile's role has that permission

| Data | anon (public) | staff |
|---|---|---|
| pages / sections | SELECT only where `status = 'published' AND is_enabled`, published `data` only (draft columns are excluded through a public view) | by `pages.*` permissions |
| blogs | SELECT where `status = 'published' AND published_at <= now()` | `blog.*` |
| offers | SELECT where active and now() is between start and end | `offers.manage` |
| menus, social_links, testimonials, faqs, case_studies | SELECT enabled rows | module permission |
| website_settings, seo_settings | SELECT where `is_public` | `settings.manage` / `seo_settings.manage` |
| seo_tools | SELECT enabled | `seo_tools.manage` |
| redirects | none (middleware reads them server-side) | `redirects.manage` |
| inquiries | **no direct access**. Submission goes through the Edge Function only. | `inquiries.*` |
| clients, inquiry_notes, profiles, roles, logs, outbox | none | permission-gated, and logs are read-only |

The service role is used only in Edge Functions and server code for actions that must bypass RLS (user admin, notification processing, inquiry insert). Each of those checks the caller's permission first.

## 7. Content, draft/publish, preview and real-time updates
1. **Draft.** Editors save into `draft_data` (sections) or draft status (pages and blogs). The public site never reads drafts.
2. **Preview.** The "Preview" button opens `/api/preview`, which turns on Next.js draft mode (signed cookie, staff only). Pages then render with the drafts.
3. **Publish.** A server action copies the draft to the published data, writes a `content_revisions` snapshot, and writes an `activity_logs` entry. It then calls **`revalidateTag()`** for the affected cache tags (`page:<slug>`, `settings`, `menus`, `blog`, `offers`, `redirects`).
4. **Live refresh.** Public pages subscribe to a Supabase Realtime broadcast channel `site-updates`. When content is published, open browsers call `router.refresh()` and update within seconds, with no reload or redeploy.
5. **Time-based content** (offer start and expiry, scheduled blog posts): a `pg_cron` job runs every minute. It flips scheduled posts to published and triggers revalidation through a database webhook, so offers appear and disappear on time.
6. **Rollback.** Any previous revision can be restored from the admin panel.

## 8. Routing architecture (middleware order)
1. Skip static assets.
2. Refresh the Supabase session cookie.
3. **Redirects.** Look up the normalized path in a cached redirect map (cache tag `redirects`, invalidated on change), then return a 301/302 and count the hit asynchronously.
4. **Maintenance mode.** When it is on, all paths except `/admin`, the two login routes, `/api/revalidate` and static files are rewritten to `/maintenance` with **HTTP 503 + Retry-After**. Logged-in staff bypass it and see a banner.
5. **Admin guard.** `/admin/*` without a valid staff session goes to `/staff-access`. Per-module permissions are checked in the layout and in server actions.
6. CMS routing: `[...slug]` resolves to `pages.slug`. A missing or disabled page returns the configured 404, or redirects when `disabled_behavior = 'redirect'`.

**Redirect safety.** Saving a redirect validates it:
- Paths are normalized: lowercase, trailing slash and query string handled.
- The destination must be a relative path or an `http(s)` URL.
- Self-redirects are blocked.
- The chain is followed for up to 10 hops, and any loop is rejected.
- The destination must not be another redirect's source unless that is intended.

The same check runs in a DB trigger, so it cannot be bypassed.

**SEO extras.**
- `sitemap.xml` and `robots.txt` are generated from the DB.
- Canonical and Open Graph tags are built per page.
- JSON-LD is added: Organization, BreadcrumbList, Article, FAQPage.
- Hidden routes and `/admin` get `noindex`.

## 9. Inquiry and Telegram flow (no lost data, no duplicates)
1. The public form posts to the Edge Function `submit-inquiry`. It validates input with Zod, uses a honeypot field and optional Cloudflare Turnstile (free CAPTCHA), and rate-limits by IP hash.
2. It inserts into `inquiries`. A trigger in the **same transaction** inserts a `notification_outbox` row with a unique key, so the inquiry is saved even if Telegram is down.
3. A DB webhook calls `process-notifications`. That function reads the bot token from Vault, sends the Telegram message (ID, name, email, phone, website/service, message, date and time in IST), and marks the row `sent`, or `failed` with a backoff.
4. A `pg_cron` job retries failed rows (up to 5 attempts). Every attempt is written to `notification_logs`.
5. **Test connection** (admin) calls `telegram-test`, which sends a test message and shows the result.

## 10. SEO tools architecture
- Each tool has its own page at `/tools/<slug>`: a client UI that calls the server handler at `/api/tools/<tool>`.
- **SSRF protection** applies to every tool that fetches a URL. Only http/https is allowed, private and loopback IPs are blocked after DNS resolution, and each fetch is limited to 10 s and 5 MB. Crawlers are capped at 50–200 pages.
- **Rate limits** are tracked per IP and day in `tool_usage`. Admins configure them.
- **Provider adapters** sit behind interfaces (`KeywordProvider`, `BacklinkProvider`, `SerpProvider`, `LlmProvider`), so a paid provider can be added or swapped without touching the UI. Without a key, the tool shows "Not configured" (and the admin can hide it). It never shows fake data.
- Results can be saved to `seo_audit_results` and linked to `seo_projects` for clients.

| Free / in-house | Free key | Paid provider needed |
|---|---|---|
| Keyword density, meta tag checker, meta title/description generator (templates), slug, robots.txt, schema, sitemap generator, broken links, SEO score, site audit | PageSpeed Insights | Keyword research, backlinks, competitor data, rank tracking (e.g. DataForSEO); AI SEO assistant, AI visibility checker (LLM APIs) |

## 11. Storage
- `media` bucket: public read, write by `media.manage`. Used for banners, logos, blog images and OG images.
- `private` bucket: no public access. Used for exports and backups.
- Images are served through `next/image` for AVIF/WebP and responsive sizes. Uploads are type- and size-validated (images up to 5 MB, SVG sanitized).

## 12. Admin dashboard data
All figures come from real queries; nothing is hardcoded:
- Inquiries today, this week and by status
- Conversion rate
- Published pages and posts
- Active offers
- Tool usage
- Failed notifications
- Recent activity

Google Analytics numbers inside the dashboard would need the GA Data API with a service account. That is an optional dependency. Without it, the GA tag is still injected on the public site.

## 13. Backups
- Supabase handles automatic daily backups. Point-in-time recovery needs the Pro plan.
- The admin "Backup" page exports content tables as JSON or CSV to the private bucket through the Edge Function `export-backup`.
- Restore or import is super_admin only and asks for confirmation. Destructive operations always need your approval.

## 14. Environment variables (`.env.example`)
```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only, never NEXT_PUBLIC_
REVALIDATE_SECRET=
PREVIEW_SECRET=
TURNSTILE_SITE_KEY= / TURNSTILE_SECRET_KEY=   # optional
GOOGLE_PAGESPEED_API_KEY=           # optional
DATAFORSEO_LOGIN= / DATAFORSEO_PASSWORD=      # optional, paid
ANTHROPIC_API_KEY=                  # optional, paid (AI tools)
```
The Telegram bot token is entered in the admin panel and stored in **Supabase Vault**. It is not kept in env or the frontend.

## 15. Implementation plan (Phases 3–8)

**Phase 3: Frontend**
- Next.js scaffold, Tailwind tokens, fonts
- Header with mega-menu, footer, WhatsApp float
- Section components
- Homepage, page templates (service/package from the PPC reference), blog, tools UI, contact
- Responsive pass

The frontend reads content through `lib/content` with typed seed data shaped **exactly like the DB schema**, so Phase 5 only swaps the data source. Nothing is hardcoded into components.

**Phase 4: Admin**
- Login routes, admin layout and sidebar (permission-aware)
- CRUD screens for every module, with the section editor, media picker, preview and publish

**Phase 5: Supabase**
- Migrations: schema, RLS, functions, triggers, cron
- Seed roles and permissions plus the first super_admin
- Storage buckets, Realtime, revalidation, and connecting all content

**Phase 6: Integrations**
- Edge Functions for Telegram, inquiries and users
- WhatsApp links per page, social links, GA4, GSC
- SEO tool handlers

**Phase 7: Testing**
- Playwright end-to-end tests: public pages without login, admin login, unauthorized access, each role, publish flow, page disable, offers, redirects, inquiry, Telegram
- RLS tests using the anon key
- Mobile viewports
- Lighthouse

**Phase 8: Delivery**
- README, installation, deployment (Vercel + Supabase), admin setup, testing report, list of external dependencies

## 16. Decisions needed from you
1. **Hosting:** Vercel + Supabase Cloud (recommended)?
2. **Supabase:** develop locally in Docker first and create the cloud project later (recommended), or do you already have a Supabase project?
3. **CAPTCHA** on the inquiry form: Cloudflare Turnstile (free, recommended)?
4. **Admin 2FA:** turn on TOTP for admins (recommended)?
5. **Paid SEO providers:** later (the tools show "Not configured" until then)?
