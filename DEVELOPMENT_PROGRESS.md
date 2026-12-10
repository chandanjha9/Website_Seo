# Development Progress

## Status

| Phase | Status |
|---|---|
| 1. Reference Analysis | **Complete. Waiting for approval to start Phase 2** (2026-12-10) |
| 2. Project Architecture | **Complete. Waiting for approval.** See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (2026-12-10) |
| 3. Frontend Design | **Complete (seed data). Waiting for review.** See §3 below (2026-12-10) |
| 4. Admin Dashboard | **In progress. Blocked:** C: drive is full, so Docker/local Supabase cannot start (see §4) |
| 5–8 | Not started |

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

## Phase 4: Admin Dashboard (in progress, 2026-12-10)

The admin panel needs a real database and real authentication, so the Supabase layer (originally Phase 5) is being built together with Phase 4. Building on a throwaway local store would have to be rewritten later.

### Done (code written, not yet run against a database)
- `supabase/migrations/…_core_schema.sql`:
  - All tables, with FKs, checks and indexes.
  - Helpers: `has_permission()`, `is_staff()`, `my_permissions()`.
  - RLS on every table; column grants hide `pages.draft` from anon.
  - Triggers: privilege-escalation guard, last-super-admin guard, redirect normalization + loop check, redirect history, inquiry → notification outbox, generic activity log.
  - Atomic `publish_page()` that saves a revision first.
- `…_roles_permissions_storage.sql`:
  - 32 permissions and 6 roles.
  - `media` bucket (public, images only, 5 MB) and a `private` bucket, with storage policies.
- `scripts/generate-seed.ts` generates `supabase/seed.sql` from the existing seed content.
- `supabase/config.jsonc`: public signup disabled, minimum password length 10.
- Supabase clients:
  - public: anon, used in cached reads
  - server: cookie session
  - admin: service role, server-only
- Repository and proxy route index switched to Supabase.
- Proxy: session refresh, `/admin` guard, maintenance mode with 503 + staff bypass.
- Inquiry insert via service role with a per-IP rate limit.
- Hidden login pages `/control-panel-access` (admin roles only) and `/staff-access`; auth DAL `requirePage` / `requireAction`.

### Blocker
Docker Desktop stopped with "There is not enough space on the disk". C: has only about 1.1 GB free, and Docker's disk image (`C:\Users\DELL\AppData\Local\Docker\wsl\disk\docker_data.vhdx`) is about 15 GB. Local Supabase needs about 3–5 GB more.

### Remaining
- Admin layout and dashboard.
- Module screens: pages + section editor + preview/publish, blog, offers, clients, inquiries, redirects, settings, users and roles.
- Migrations run and tested; RLS tests.
