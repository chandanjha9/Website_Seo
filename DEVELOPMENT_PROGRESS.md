# Development Progress

## Status

| Phase | Status |
|---|---|
| 1. Reference Analysis | **Complete. Waiting for approval to start Phase 2** (2026-12-10) |
| 2. Project Architecture | **Complete. Waiting for approval.** See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (2026-12-10) |
| 3. Frontend Design | **Complete (seed data). Waiting for review.** See §3 below (2026-12-10) |
| 4. Admin Dashboard | **Complete. Waiting for review** (2026-12-10). Supabase integration (Phase 5) was also done, since the admin panel needs it |
| 5. Supabase Integration | **Complete** (done together with Phase 4) |
| 6. Integrations | **Complete. Waiting for review** (2026-12-10) |
| 7. Testing | **Complete** (2026-12-10). See [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) |
| 8. Final Delivery | Not started |

---

## Phase 1: Reference Analysis (preliminary)

### 1.1 Inputs inspected
- Project folder `d:\Desktop\SEOwebsite`: **empty**. There is no existing code and no reference files yet.
- Public homepage of https://www.seodiscovery.com/ (one read-only fetch, as text). CSS and design tokens did not come through, so the colors, fonts, radii and shadows below are still **unknown**.

### 1.2 Reference structure observed

**Header**
- Utility bar with a free-audit line, email, phone numbers and a WhatsApp link.
- Logo, partner badge, mega-menu, and two CTAs: Contact and Free Consultation. Neither is a login, which matches our no-login rule.
- Mega-menu groups: Who We Are · SEO Services (6 sub-groups) · Digital Marketing (9 sub-groups) · Case Studies · Resources.

**Homepage sections, in order** (each one becomes an admin-managed `page_sections` row)
1. Hero: headline, image, 2 CTAs, response-time note
2. Stats bar: 5 counters
3. Recognition / press logos strip
4. Pricing / package cards: 5 cards, one marked "Most Popular"
5. Client logo walls: 2 grids
6. Case study cards: challenge, result, keyword table, link
7. Video testimonials
8. Team / capability block plus 3 feature blurbs
9. WhatsApp advisor cards ("Chat now") plus a booking CTA
10. Long-form USP / "why choose us" text blocks
11. "What makes us different" proof tiles
12. Reviews banner, proof screenshots, awards grid, 4 pillars, review-platform block, product promo, tabbed FAQ, partners, global offices, CEO message
13. Footer: 6 link columns, legal row, contacts, offices, social icons
- Floating WhatsApp button. The homepage has no inline form and no blog feed.

### 1.3 Proposed page inventory (our site)

| Type | Route pattern | Source |
|---|---|---|
| Home | `/` | sections CMS |
| About, Why Us, Methodology, Reviews, Awards | `/about`, … | pages CMS |
| Service pages (SEO, Local, AI SEO, PPC, Social, Content, Web Design, …) | `/services/[slug]` | pages CMS |
| Packages / pricing | `/packages/[slug]` | pages CMS |
| Industries | `/industries/[slug]` | pages CMS |
| Case studies / portfolio | `/case-studies`, `/case-studies/[slug]` | CMS (new table: `case_studies`) |
| Blog | `/blog`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]` | blogs |
| SEO tools hub plus 18 tools | `/tools`, `/tools/[tool]` | seo tools |
| Contact / free consultation / free audit | `/contact`, `/free-consultation`, `/free-audit` | inquiry forms |
| Legal: privacy, terms, refund, disclaimer | `/privacy-policy`, … | pages CMS |
| HTML sitemap, 404, maintenance | `/sitemap`, … | system |
| Admin login (hidden) | `/control-panel-access` | auth |
| Staff login (hidden) | `/staff-access` | auth |
| Admin app | `/admin/*` | protected |

Clean URLs with no `.php`. The redirect manager can map legacy URLs if they're ever needed.

### 1.4 Design specification (extracted from the reference CSS)
Sources: the provided `reference` file (the HTML of the PPC Packages page) and the live homepage stylesheets (`newonlyhome.css`, `sd-home-inline.css`, `footer.css`). Values were ranked by how often they occur.

**Color tokens.** Decision: use the same colors as the reference. Each is stored in `website_settings` and can be edited from the admin panel.

| Token | Hex | Use in reference |
|---|---|---|
| `primary` | `#1ea8aa` | Teal: main brand color, icons, highlights (most used) |
| `primary-dark` | `#2a7366` | Dark teal: buttons, hover states |
| `primary-deep` | `#0e9488` | Teal variant: badges, stats |
| `primary-soft` | `#e6f6f4` | Light teal backgrounds |
| `accent` | `#f55925` | Orange: main CTAs |
| `accent-hover` | `#ff7a55` | Orange hover |
| `secondary` | `#ffa800` | Amber: secondary buttons, stars, highlights |
| `dark` | `#262d37` | Footer and dark band background |
| `ink` | `#111827` | Headings |
| `text` | `#4b5563` | Body text |
| `muted` | `#5e6f69` / `#9ca3af` | Secondary text |
| `surface` | `#f9f9f9` / `#f6f4ef` | Light section backgrounds |
| `border` | `#e5e7eb` | Card borders and dividers |
| `success` | `#079455` | Results and "win" figures |
| `whatsapp` | `#25d366` | WhatsApp button |

**Typography**
- Main font: **Poppins** at 400/500/600/700/800 (headings 600–700, body 400).
- Secondary: **Montserrat** on some buttons. **JetBrains Mono** for figures and stats. **Instrument Serif** italic for accent words in headings.
- Scale from the reference: h2 `clamp(28px, 3.2vw, 40px)`, h3 18–20px, h4 16–17px, body 15–15.5px, lead 15.5–16.5px, eyebrow 12.5–13px.

**Shape**
- Border radius: 5px (small buttons), 8–14px (cards), 999px (pills and badges), 50% (avatars and icon circles).
- Shadows: soft, e.g. `0 0 10px 2px rgb(0 0 0 / 8%)`.
- Header: white with a thin bottom border. Footer: `#262d37` with grey text and white links.

**Page template, from the PPC Packages reference.** This becomes our reusable "Service / Package page" template:
why-section → stats → pricing packages (comparison tables) → platforms → industries → process steps → results / testimonials → FAQ accordion → CTA banner → service locations → footer.

Still to confirm once we build: animations and hover details, and the mega-menu layout. Those need the rendered page and will be checked visually in Phase 3.

### 1.4a Placeholder brand
Decision: the company name and logo are placeholders for now.
- Name: **RankVista Digital** (placeholder)
- Logo: a simple SVG wordmark in teal and orange
- Both are editable in Admin → Website Settings. No code change is needed to swap in the real brand.

### 1.5 Brand / IP boundaries (applies to every phase)
Layout, structure, section patterns and the general visual style are fine to follow. The following **must not** be reused and will be replaced with your own content or placeholders:
- The reference's name, logo, Google Partner and other partner badges, award, press and DMCA badges
- Client logos, case studies, testimonials, videos, team photos, staff names, statistics, prices, office addresses
- Their copywriting, images and JS/CSS code (we write an original implementation)

Partner or award badges should appear only if your company actually holds them.

### 1.6 SEO tools: external dependencies (decide before Phase 3/6)

| Tool | Can be built in-house (free) | External dependency |
|---|---|---|
| Keyword Density Checker | ✅ | none |
| Meta Tag Checker | ✅ (server-side fetch) | none |
| Meta Title / Description Generator | ✅ template-based | Optional: LLM API (paid) for AI-written variants |
| URL Slug Generator | ✅ | none |
| Robots.txt Generator | ✅ | none |
| Schema Markup Generator | ✅ | none |
| Sitemap Generator | ✅ (own crawler, page limit) | none |
| Broken Link Checker | ✅ (own crawler, page limit) | none |
| SEO Score Checker / Website SEO Audit | ✅ (own crawler plus rule engine) | Optional: PageSpeed API |
| Page Speed Analysis | – | **Google PageSpeed Insights API**: free with an API key, quota limits |
| Keyword Research (volumes, difficulty) | ❌ | **Paid**: DataForSEO / Semrush / Ahrefs API (Google Keyword Planner needs an Ads account) |
| Backlink Checker | ❌ | **Paid**: DataForSEO / Ahrefs / Moz / Majestic |
| Competitor Analysis | partial (on-page compare) | **Paid** for traffic and keyword data |
| Rank Tracking | ❌ | **Paid** SERP API: DataForSEO / SerpApi / ValueSERP |
| AI SEO Assistant | ❌ | **Paid** LLM API (e.g. Claude) |
| AI Visibility Checker | ❌ | **Paid** APIs for each AI engine queried |

Without a provider key, the paid tools will show a clear "not configured" state set from the admin panel. Nothing will be faked.

### 1.7 Other external requirements
- A Supabase project (URL, anon key, and a service-role key that stays server-only)
- A Telegram bot token and chat ID (from @BotFather)
- A Google Analytics 4 ID and a Search Console verification code (optional)
- A hosting target. Vercel is recommended for Next.js.

### 1.8 Initial architecture direction (detailed in Phase 2)
- **Next.js (App Router) + TypeScript + Tailwind.** SSR/ISR gives crawlable SEO pages. Middleware handles redirects, maintenance mode, disabled pages and admin route protection.
- **Supabase:** Postgres with RLS, Auth (no public sign-up; admin-created users via an Edge Function using the service role), Storage for media, and Realtime plus on-demand revalidation so published changes appear without a redeploy.
- **Edge Functions:** Telegram notify with an outbox/retry table (no lost inquiries, no duplicates), user admin, and SEO tool proxies that keep API keys server-side.
- Draft/published states are stored per page, section and blog post, with a preview mode through Next.js draft mode.
- Additional tables beyond the spec: `case_studies`, `testimonials`, `faqs`, `redirect_logs`, `notification_outbox`, `tool_settings`.

### 1.9 Open items before Phase 1 can be closed
1. ~~Reference files~~: the PPC page HTML was received and the homepage CSS was analyzed. More page sources are optional.
2. ~~Brand~~: placeholder name and logo, reference colors (decided). Real contact details are still needed; placeholders will be used until then.
3. Choose which paid SEO data providers, if any, to budget for.
4. Approve the architecture direction above.

---

## Phase 3: Frontend (complete with seed data, 2026-12-10)

Decisions used: the recommended options from ARCHITECTURE §16 (Vercel + Supabase, local-first development, Turnstile later, admin 2FA, paid SEO providers later).

### Stack
Next.js 16.5 (App Router, Cache Components, Turbopack) · React 19.3 · TypeScript · Tailwind 4 · lucide-react · zod 4.
Note: in Next 16, middleware is now `proxy.ts`, and caching uses `'use cache'` with `cacheTag`/`cacheLife`.

### What was built
- **Content layer**:
  - `lib/content/types.ts` mirrors the DB schema.
  - `lib/content/seed/*` holds the placeholder content.
  - `lib/content/repository.ts` holds cached, tagged read functions. This is the only data source for the public site, and it is the single place Phase 5 swaps to Supabase.
- **Layout**:
  - Top bar (shows an active top-bar offer if there is one).
  - Sticky header with mega-menu and mobile drawer. No login, register or sign-up links anywhere.
  - Footer with menu columns, contacts, social links and legal links.
  - Floating WhatsApp button with per-page number/message overrides and encoded `wa.me` links.
- **Theme**:
  - Reference colors as CSS variables; the root layout injects the admin-editable branding (hex-validated).
  - Poppins, JetBrains Mono and Instrument Serif fonts.
- **16 section types**, rendered in their configured order with enable/disable support: hero, stats, trust_strip, card_grid, pricing, pricing_table, process, testimonials, case_studies, faq, cta, rich_text, tools, offers, blog_feed, contact_form.
- **Pages**:
  - Homepage
  - 18 CMS pages: 9 services, 2 packages (PPC follows the reference structure), about, why us, process, contact, free consultation, privacy, terms
  - Blog: listing, search, pagination, categories, tags, post page with related posts
  - Tools hub plus 18 tool pages
  - 404 page and maintenance screen
- **Working tools** (browser-only, no API): keyword density, meta title generator, meta description generator, URL slug, robots.txt, schema markup.
  - The other 12 tools show an honest "coming soon / provider not configured" page and are `noindex`.
- **Offers**: only active offers inside their date window are shown. Cache life is in minutes, so an expired offer disappears without a deploy.
- **SEO**:
  - Per-page title, description, canonical and Open Graph.
  - JSON-LD for Organization, BreadcrumbList, FAQPage and BlogPosting.
  - `sitemap.xml` and `robots.txt` generated from content; admin and login routes disallowed.
- **proxy.ts**:
  - Runs admin-managed 301/302 redirects.
  - Applies the 404 or redirect behaviour of disabled pages.
  - Returns a **real HTTP 404** for unknown URLs. Streamed pages can't change their status after the shell is sent, so the proxy checks a route index first.
  - The redirect loop/validation helper is in `lib/routing/redirects.ts`.
- **Inquiry form**:
  - Zod validation, honeypot field, server action, reference ID on success.
  - Phase 3 storage writes to `.data/inquiries.json` (local only, gitignored). Phase 5/6 replaces this with the Supabase Edge Function plus the Telegram outbox.

### Testing done
- `npm run build`: passes; 64 pages prerendered.
- HTTP checks: every page returns 200; unknown pages, posts, categories and tools return 404; `/seo-services` returns 301 to `/services/seo` with the query string kept; the 404 page is `noindex`.
- No login, register or sign-up UI on public pages (the only "sign up" text is inside the offer copy).
- Browser test in Edge via playwright-core:
  - Form validation errors show, and a valid inquiry is saved with a reference ID.
  - The slug and keyword density tools give correct output.
  - The mega-menu and mobile menu open.
  - Mobile has no horizontal overflow; no console or page errors.
- Visual check against the reference: fixed a CSS layer bug (heading colors on dark sections), the hero card overlap and the mega-menu fade speed.

### Known limitations / next
- All content is placeholder: brand, contacts, sample testimonials and case studies (clearly marked "Sample"), prices.
- Maintenance mode currently renders from the layout with status 200. Phase 5 moves it into the proxy with 503 and an admin bypass.
- Rich text is rendered as HTML; sanitizing on save is part of Phase 4/5.
- Server-side tools (meta checker, audit, broken links, sitemap) are Phase 6. API tools need provider keys.

### Run locally
```
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

---

## Phase 4: Admin Dashboard + Supabase integration (complete, 2026-12-10)

### Infrastructure
- **Supabase Cloud** project (the free plan; local Docker wasn't possible because C: was full). Region: ap-southeast-2 (Sydney).
- 4 migrations applied with `supabase db push`:
  - Core schema: 29 tables, FKs, checks and indexes.
  - RLS on every table.
  - 32 permissions and 6 roles.
  - Storage buckets.
  - Anon helper grants.
  - Per-key settings policy and activity insert policy.
- `supabase/seed.sql` (generated from `lib/content/seed`) loaded the starting content.
- Clients:
  - public: anon, used in `use cache` reads
  - server: cookie session; `await io()` first so background prefetch prerenders never touch the session
  - admin: service role, server-only, used only for user admin and public inquiry inserts
- **proxy.ts**:
  - Session refresh.
  - `/admin` and `/preview` guard.
  - Maintenance mode with 503 and a staff bypass.
  - Redirects.
  - Disabled pages.
  - Real 404s, using a 10 s in-memory route index from Supabase.

### Admin modules (sidebar is filtered by permission)
- **Dashboard**: live counts (inquiries today/7 days/by status, conversion rate, clients, live pages, unpublished drafts, posts, active offers), recent inquiries, recent activity.
- **Pages & Content / Homepage**:
  - Create pages; edit with a section editor covering 16 section types (schema-driven form builder).
  - Add, reorder, hide and delete sections; edit section style.
  - Page settings (slug, template, banner, enable/disable with 404 or redirect) and an SEO tab with a Google preview.
  - **Draft → Preview (/preview/[id]) → Publish** (atomic `publish_page()` saves a revision), discard draft, and load an old revision.
  - The homepage is protected (slug can't change, can't be disabled).
- **Header & Footer, Website Settings, WhatsApp, SEO Settings**:
  - Settings cards, validated on save: hex colors, GA ID, E.164 WhatsApp numbers, URLs.
  - Saving updates the live site immediately through `updateTag`.
- **Menus**: header mega menu (three levels), footer columns, legal links.
- **Social Media**: add, edit, remove, reorder, enable/disable.
- **Media Library**: upload (PNG/JPEG/WebP/AVIF/GIF, 5 MB, dimensions read; SVG blocked), alt text, copy URL, delete. The image field in every form can upload or replace.
- **Blog**:
  - Posts with draft/publish/schedule (a future date becomes scheduled).
  - Categories, auto-created tags, featured image, author, SEO fields, sanitized HTML, reading time.
  - List with search and filters.
- **Offers**: schedule window (start/end validated), placement, priority, active toggle; live/scheduled/expired status shown.
- **Redirects**: 301/302, search, enable/disable, per-redirect history, loop/self/chain validation in the app and again in a DB trigger.
- **Inquiries**:
  - Search, status filter and date range, with pagination.
  - Detail view with status, assign to staff, internal notes, convert to client, delete.
  - **CSV export** (formula-injection safe).
- **Clients**: search, status filter, pagination, detail view with linked inquiries, account manager.
- **Users**:
  - Create user (one-time temporary password), edit, deactivate (Auth ban), reset password, delete.
  - Guards: only a super admin can manage super admins; the last super admin is protected; you can't delete or deactivate yourself.
- **Roles & Permissions**: permission matrix, create and delete custom roles (system roles are locked).
- **Activity Logs**: append-only audit trail with a type filter.
- **SEO Tools**: show/hide each tool on the website.
- **My account**: change your own password (re-verifies the current one).
- Telegram, Notifications and Backup are shown as "Phase 6" in the sidebar and are not clickable. There are no fake screens.

### Security
- Public sign-up is blocked in the app: there is no route for it, and login requires an active profile with a role.
- **To do in the Supabase dashboard:** Authentication → turn off "Allow new users to sign up". The `config.jsonc` setting only applies to local Supabase.
- `/control-panel-access` accepts only roles with `is_admin_role`; `/staff-access` accepts other active staff. Both are noindex and never linked.
- Every server action checks the permission (`runAction`); RLS enforces it again. Rich text is sanitized server-side with an allow-list.
- `scripts/rls-check.mjs`: **14/14 pass**. The anon key can read published content only; it cannot read inquiries, clients, profiles, logs or drafts; it cannot write anything.

### Testing (tests/e2e/admin-flow.mjs, Edge via playwright-core, temporary QA accounts created and then deleted)
- Every feature passed across the final runs:
  - RBAC: signed-out redirect; staff refused on the admin login and accepted on the staff login; content editor menu filtered, blocked from /admin/users, no Publish button.
  - Pages: create → publish → live; disable → 404; delete; a draft doesn't leak to the live site; preview shows the draft; discard.
  - Redirects: 301 works; a loop is rejected.
  - Settings: top bar saved and reverted.
  - **Public pages still return 200 after revalidation.**
  - Public inquiry → admin status, note, delete; CSV download.
  - Media upload and delete; offer date validation; all admin pages load; sign out.
- One staff-login step timed out in one run (slow Supabase response). It passed in isolation, and the login wait was raised to 45 s.
- Bugs found by the tests and fixed:
  1. A Supabase clock read during a prefetch prerender cleared the session cookie. Fixed with `await io()`.
  2. Public CMS pages returned **500 after any publish**: `usePathname` and `params` were outside Suspense. Fixed with Suspense boundaries.

### Your next steps
1. Supabase dashboard: disable sign-ups (see above).
2. Create your super admin: `node --env-file=.env.local scripts/create-admin.mjs --email you@company.com --name "Your Name"`, sign in at `/control-panel-access`, then change the password in **My account**.

### Known limitations
- Redirect hit counts are not tracked yet.
- Maintenance mode and new or removed slugs take effect within about 10 s (proxy cache).
- The project region is Sydney; a Mumbai project would be faster for Indian visitors. It can be moved before go-live.

---

## Phase 6: Integrations (complete, 2026-12-10)

### Telegram notifications
- The bot token is stored in **Supabase Vault**, through `set_integration_secret()`, which requires `telegram.manage`.
  - Staff only ever see "configured ✓". The value can be read only by the service role (`get_integration_secret()`).
  - It never reaches the browser and is not kept in env files.
- Flow:
  1. The inquiry is inserted.
  2. A DB trigger queues an outbox row in the **same transaction**, so the inquiry is never lost.
  3. `after()` sends the alert once the visitor already has their response.
  4. On failure, retries back off at 1/5/15/60/240 minutes, up to 6 attempts.
- **No duplicates**: `UNIQUE(event, entity_id, channel)`, plus atomic claiming with `FOR UPDATE SKIP LOCKED` (`claim_notifications()`). Rows stuck in processing are released after 5 minutes.
- Every attempt is written to `notification_logs`.
- Admin → **Telegram**:
  - Token field (write-only), chat ID, **Detect chat ID** (reads bot updates), **Send test message**, enable switch, remove token.
  - Step-by-step @BotFather guide on the page.
- Admin → **Notifications**: queue plus delivery log, "Retry N failed".
- Retry worker `GET /api/cron/notifications` with `Authorization: Bearer $CRON_SECRET` (timing-safe comparison).
  - Schedule it after deployment with Supabase pg_cron + pg_net, or any pinger.
  - Each new inquiry also drains the queue.

### Server-side SEO tools (live, no login)
- Engine: `lib/tools/safe-fetch.ts`
  - **SSRF-safe**: only http/https on ports 80/443.
  - DNS answers are checked at connect time (blocks private, loopback, link-local, metadata, CGNAT and multicast; defeats DNS rebinding).
  - Redirects are re-validated; 3 MB body cap; timeouts.
- Tools:
  - **Meta Tag Checker**: every meta, OG, Twitter and hreflang tag, with recommendations.
  - **SEO Score Checker**: 23 weighted checks across meta, content, technical, social and performance, with a score ring.
  - **Website SEO Audit**: crawls up to 15 pages; issues by severity (broken pages, missing or duplicate titles and descriptions, H1, thin content, noindex, alt text, slow pages, robots.txt, sitemap).
  - **Broken Link Checker**: 8 pages and up to 150 links; status codes and where each link was found.
  - **Sitemap Generator**: crawls up to 100 pages, skips noindex and non-canonical pages; copy or download the XML.
  - **Page Speed**: Google PageSpeed Insights (lab metrics, real-user CrUX data, opportunities). Mobile or desktop.
- API: `POST /api/tools/[tool]`, limited per IP per tool per day (limit set in Admin → SEO Tools; crawlers 20/day, others 50/day). Results are stored in `seo_audit_results`.
- Paid-data tools (keyword research, backlinks, competitor analysis, rank tracking, AI assistant, AI visibility) still show an honest "coming soon / provider not configured" page. No fake data.

### Other
- **Redirect hit counter**: the proxy records hits after responding (`record_redirect_hit()`); the admin list shows Hits and Last hit.
- **Backup**: JSON export (content / CRM / all) for `backup.manage`, logged in the activity log. There is no one-click restore by design: restores need approval.
- WhatsApp, social links, GA4 and Search Console verification were already admin-managed (Phases 3–4).

### Testing
- SSRF checks: localhost, 127.0.0.1, 169.254.169.254, 10.x, 192.168.x, [::1], file://, :8080 and a DNS name that resolves to 127.0.0.1 are **all blocked**.
- Real runs:
  - Meta tags and score on example.com: correct (that page really has no H1).
  - books.toscrape.com: audit of 15 pages in 3.3 s; 150 links checked with 0 broken; sitemap of 100 URLs.
- `tests/e2e/phase6-flow.mjs`: **12/12 pass**, using a deliberately invalid bot token:
  - Format validation; can't enable without a chat ID.
  - Token stored in Vault and **not present in the page HTML**.
  - Test message reports the rejected token.
  - **Inquiry saved while Telegram failed** (HTTP 401 logged, retry scheduled); duplicate outbox row rejected; retry button works; remove token disables notifications.
  - Backup JSON valid; public SEO score UI renders; redirect hit counter goes 0 → 1.
- `tests/e2e/admin-flow.mjs` regression:
  - Everything passed when run on its own.
  - The 4 staff-login steps failed when it ran immediately after the Phase 6 suite. Suspected cause: Supabase sign-in rate limiting from repeated logins on one IP (not confirmed). The test now prints the page's alert text if it happens again.

### Needs your input
1. **PageSpeed API key (free).** Google currently rejects keyless requests ("quota reached"). Create a key at Google Cloud Console → APIs & Services → enable "PageSpeed Insights API" → Credentials → API key, then add `GOOGLE_PAGESPEED_API_KEY=` to `.env.local`.
2. **Telegram bot.** Create it with @BotFather and set it up in Admin → Telegram (guide on the page).
3. **CRON_SECRET.** Add a long random value to `.env.local`. The retry schedule is wired up at deployment (Phase 8).
4. **Paid SEO data and AI tools** need a provider decision (e.g. DataForSEO, an LLM API) before they can be built.

### Known notes
- `node-html-parser` pulls in `css-what`, which has a moderate advisory (deeply nested *selector* strings). It's not exploitable here: we only use fixed selectors and never parse user-supplied selectors.

---

## Phase 7: Testing (complete, 2026-12-10)
See **docs/TESTING_REPORT.md**. Highlights:
- **10 bugs found and fixed**, including client-reported lost inquiries (autofill filled the honeypot), 500s after publishing, logouts after form actions, and form input lost on validation errors.
- Test totals: unit 12 · RLS public 14 · RLS every role 138 · app role routes 192 · admin flow 30 · Phase 6 flow 12 · inquiry flow 7 · responsive 60 · scheduling 6 (all passing). Lighthouse: SEO 100, performance 95–100, accessibility 96, best practices 100.
- New feature (client request): hero website box opens **/get-started** with the URL pre-filled; new admin-editable **project_form** section (migration 6).
- Commands: `npm test`, `npm run test:security`, `npm run test:e2e [-- --slow]`.
- Open decision: brand colour contrast (WCAG AA). The reference colours were kept; accessible variants are suggested in the report.

---

## Client changes after Phase 7 (2026-12-11)
- **Large image uploads no longer break the page.** Uploads used to fail on the server's 1 MB request limit.
  - The browser now checks every image before upload (type, size).
  - Photos over 800 KB or wider than 2400 px are resized and converted to WebP automatically.
  - Anything still over 5 MB, or over 25 MB to begin with, gets a clear message.
  - Server action body limit raised to 6 MB (`next.config.ts`).
  - Code: `lib/media/prepare-upload.ts`, used by Media Library and every image field.
- **Website popup** (Admin → Website → Popup, settings key `popup`, no migration):
  - Centred modal with a lead form (saved to Inquiries, source `<page> (popup)`) or a button.
  - Settings: delay, exit intent, frequency (session/day/week), show on all pages, homepage only or listed paths (`/blog/*` wildcards), and excluded paths.
  - Preview on any URL with `?popup=preview`. Automated browsers don't get it.
  - Code: `components/layout/SitePopup.tsx`.
- **Interlinking:**
  - Rich-text and section text fields have an editor toolbar (bold, headings, lists, link, preview) and an **Internal link** picker. The picker searches every published page, blog post and tool.
  - Section texts (subtitles, hero description, cards, process steps, FAQ answers, CTA text) accept `[text](/page)`. FAQ JSON-LD strips the link markup.
  - Internal links are highlighted on the website (`.internal-link`, `.prose-cms a[href^="/"]`), with a light variant on dark backgrounds.
  - Code: `components/admin/TextEditor.tsx`, `app/admin/link-targets.ts`, `components/ui/LinkedText.tsx`.
- Editor images and tables can no longer overflow the page.
- New test: `tests/e2e/content-features.mjs`, added to `npm run test:e2e`.

## Premium design pass (2026-12-12)
- **Cards:**
  - `.pcard` gives every card a soft lift, a gradient hairline border on hover and a press effect on click.
  - Applies to services, pricing, case studies, testimonials, blog, tools and stats.
  - Every card in a row has the same height.
- **Buttons:** `.btn-fx` adds a gloss sweep on hover, a press-down and a ripple on click. Primary buttons use a brand gradient.
- **Scroll reveal:** headings and card grids fade up with a stagger (`[data-reveal]`, `[data-stagger]`, `components/layout/Interactions.tsx`).
  - Content stays visible without JavaScript.
  - Reduced-motion is respected.
- **Header:** frosted glass with a shadow once the page is scrolled.
- **Section headings:** eyebrow pill and gradient accent words.
- **Backgrounds:** dotted texture on tinted sections, glowing CTA band and footer.
- **Alignment fixes:**
  - Pricing cards keep prices and features on one line across cards.
  - Case-study headers line up using CSS subgrid.
  - Blog cards without an image show branded artwork instead of repeating the title.
- **Overlap fix:** on phones the floating WhatsApp button is smaller and appears only after scrolling, so it no longer covers the hero text.

## Review wall, counting stats, pricing upgrade (2026-12-12)
- **Testimonials → "Review wall" layout** (Admin → section Layout):
  - Three columns of reviews scroll upwards forever at 54, 66 and 60 seconds; the middle column runs the other way.
  - The top and bottom edges fade out.
  - Hover, focus or a touch-press pauses a column, and a Pause button stops them all.
  - Service filter chips (a radio group) dim the other reviews to 22% in grey instead of reflowing.
  - **Calculated, not hard-coded:** the score and review counts come from the reviews themselves.
  - New review fields: highlight phrase, tag, month, verified.
  - **Phones:** one column, 460px tall. **Reduced motion:** an ordinary scroll box.
  - The homepage gets 12 clearly-marked sample reviews (no names, dates or verified ticks) via `scripts/apply-review-wall.mts`.
- **Hero stats bar:**
  - A "By the numbers" label.
  - Values count up from zero, with a thin bar filling under each number, when the bar comes into view.
  - The server HTML has the real numbers, for SEO and reduced motion.
- **Pricing cards (`PricingPlans.tsx`):**
  - Monthly/Yearly toggle with a springy knob, driven by `yearlyMonthsFree`; yearly prices are calculated.
  - Odometer prices.
  - A "billed yearly, you save" note.
  - The highlighted plan is a dark card.
  - "Compare every feature" table: grouped, animated open with grid-template-rows, closed with Escape.
  - **Phones:** the cards become a scroll-snap row centred on the highlighted plan, and the table shows one plan at a time.
  - Homepage extras applied via `scripts/apply-pricing-extras.mts`.

## Client logo carousel: "Smart marketing for mid-size businesses" (2026-12-12)
- **New section type `logo_carousel`** (migration 7 only widens the allowed section types).
  - Admin-editable per logo: name, town, industry, mark, brand colour, wordmark style, quote, author, result, and a "sample" flag.
- **Two rows of 12 logo tiles:**
  - Row 1 drifts left and row 2 right, at 46 px/s (34 on phones).
  - Each row is one real set plus aria-hidden clones, wrapped by the width of one set, with masked edges.
  - Logos rest in greyscale at 82% opacity; hover, focus or selection shows the brand colour with an outline and a 3px lift.
- **Interaction:**
  - Hover eases a row to a stop; dragging scrubs it with momentum.
  - Tapping a logo opens a dark quote panel with the result.
  - Keyboard focus stops the row and centres the logo; Enter opens it.
  - Round pause button.
  - Phones: 166×70 tiles. Reduced motion: still rows that can still be dragged.
- **Homepage content:** 24 invented sample brands, each labelled "Sample" in the panel.
  - Added after "What We Do" via `scripts/apply-logo-carousel.mts`, which refreshes only all-sample data.
  - Replace them with real clients before launch.
- 2026-12-12 (client request):
  - Pause removed from the review wall and the logo carousel: no buttons, and they keep moving on hover, focus or touch. Reduced-motion still stops them.
  - Hero video is no longer zoomed:
    - Desktop: the section follows the video's 16:9 shape, capped at 1200px.
    - Phones: the full frame sits at the top with a blurred still behind the rest.
- 2026-12-12 (client request): the homepage "Ready to grow…" CTA band became a **"Talk to our senior strategists directly" card**.
  - Uses the CTA section's new `layout: "team"`.
  - Left side: tick list and small facts. Right side: WhatsApp contacts with initials or photo, and a "book a call" box.
  - The "online" badge follows office hours in India time (admin-set), so it never claims the team is online outside hours.
  - Team names are role placeholders. Add real people (name, photo, own WhatsApp number) in Admin → Homepage → CTA section.
  - Applied via `scripts/apply-team-cta.mts`.
- 2026-12-12 (client requests):
  - **Process steps:** self-playing step progress. Each step completes in turn with a spring-in check, the current step's ring glows, the connector fills, and it loops. Click a step to jump. Reduced motion shows all steps done.
  - **Header nav:** pill bar with a sliding highlight that glides to the hovered item and returns to the current page.
  - **Wording now editable in the admin:** review-wall labels, team-card badges and "Chat now" text, and the logo-carousel hint.
