# Testing Report: Phase 7

**Project:** SEO website and admin CMS (Next.js 16 + Supabase)
**Date:** 2026-12-10
**Environment:** production build (`next build && next start`) on Windows 11, Microsoft Edge (Chromium) through playwright-core, and the Supabase Cloud project (ap-southeast-2)

---

## 1. Summary

| Area | Result |
|---|---|
| Lint · TypeScript type-check · unit tests (`npm test`) | ✅ 12/12 unit tests, 0 lint or type errors |
| Database security, public key (`scripts/rls-check.mjs`) | ✅ 14/14 |
| Database security, **every role** signed in directly against the DB (`tests/security/rls-roles.mjs`) | ✅ **138/138** (6 roles × 23 operations) |
| App permissions, **every role × every admin page** (`tests/e2e/role-routes.mjs`) | ✅ **192/192** |
| Denied pages leak no data (`tests/security/denied-routes.mjs`) | ✅ redirect only; no records in the HTML |
| Admin end-to-end flows (`tests/e2e/admin-flow.mjs`) | ✅ 30/30 |
| Phase 6 integrations (`tests/e2e/phase6-flow.mjs`) | ✅ 12/12 |
| Inquiry delivery and hero website box (`tests/e2e/inquiry-debug.mjs`) | ✅ 7/7 |
| Responsive layouts, 3 viewports (`tests/e2e/responsive.mjs`) | ✅ 60/60 |
| Time-based content (`tests/e2e/scheduling.mjs`) | ✅ 6/6 (changes went live within 34 s) |
| Lighthouse (5 key pages × mobile/desktop) | ✅ Performance 95–100 · Accessibility 96 · Best practices 100 · **SEO 100** |
| SSRF protection for the SEO tools | ✅ every private or reserved target blocked |

How to re-run:
```bash
npm test                       # lint + types + unit
npm run test:security          # RLS: public key + every role
npm run build && npm start     # then, in a second terminal:
npm run test:e2e               # all browser suites (add -- --slow for scheduling)
```
The E2E runner creates temporary QA accounts and **always deletes them**, together with any test pages, redirects, inquiries and media.

---

## 2. Bugs found and fixed during testing

| # | Severity | Bug | Fix |
|---|---|---|---|
| 1 | **High** | **Real inquiries could be silently lost.** Browser autofill and extensions can fill the off-screen spam-trap field; the server then showed "Thank you!" but stored nothing. Reported by the client and reproduced. | The trap is now `display:none` with a name autofill ignores, plus a 2-second time trap. **Suspected spam is stored** as `rejected` with a reason (visible in admin, no Telegram alert). Nothing is ever dropped. |
| 2 | **High** | After any publish, CMS pages returned **HTTP 500**: `usePathname` and `params` were read outside `<Suspense>` during on-demand revalidation. | Suspense boundaries in the menu, the WhatsApp button and the dynamic routes. A regression test checks that public pages still return 200 after a publish. |
| 3 | **High** | Staff were **logged out after any form action**: a Supabase clock read during a background prefetch prerender cleared the session cookie. | `await io()` before session access (`lib/supabase/server.ts`). |
| 4 | Medium | React 19 resets forms after an action, so **visitors lost everything they typed** on a validation error. | The server echoes the submitted values on error and the form restores them. |
| 5 | Medium | `/admin/blog/new` and `/admin/clients/new` opened for view-only roles (saving was already blocked). | Create pages now require the edit permission. |
| 6 | Medium | The auth cookie was readable by JavaScript and lived 400 days. | `httpOnly`, `secure` in production, 7-day expiry. |
| 7 | Low | The admin search box didn't strip `"`, `\`, `*`, `:` or `_` before PostgREST `or()` filters. | Shared `safeSearch()` helper with a unit test. LIKE wildcards are escaped in client e-mail matching. |
| 8 | Low | Tool pages overflowed horizontally on mobile (long lines in code boxes widened grid columns). | `min-w-0` on tool grid columns. The responsive test now covers all tool layouts. |
| 9 | Low | Accessibility: non-descriptive "Learn more" links and star ratings with `aria-label` on a plain `div`. | Screen-reader text names each link's target; ratings use `role="img"`. |
| 10 | Low | Missing `Permissions-Policy` and `Strict-Transport-Security` headers. | Added in `next.config.ts`. |

---

## 3. Requirement checklist (from the project brief)

| Requirement | Test(s) | Result |
|---|---|---|
| Public pages work without login; no login/register UI | `admin-flow` (signed-out checks), `responsive`, manual review | ✅ |
| Admin login (`/control-panel-access`) admin roles only; staff login (`/staff-access`) | `role-routes` | ✅ |
| Unauthorized access blocked (signed out, wrong role, direct DB access) | `admin-flow`, `role-routes`, `rls-roles`, `denied-routes` | ✅ |
| User roles and permissions | `rls-roles`, `role-routes` | ✅ |
| Content updates reflect on the live site (no redeploy) | `admin-flow` (publish → live; settings → header) | ✅ |
| Draft / preview / publish / discard | `admin-flow` | ✅ |
| Image upload / replace / delete | `admin-flow` (media), `phase6` | ✅ |
| Page enable/disable → 404 | `admin-flow` | ✅ |
| Offers appear and expire automatically | `scheduling` | ✅ |
| Blog draft / scheduled publishing | `scheduling`, `rls-roles` | ✅ |
| Redirects 301/302, loop prevention, hit counter | `admin-flow`, `phase6`, unit tests, DB trigger | ✅ |
| Inquiry submission → admin (status, notes, export) | `admin-flow`, `inquiry-debug` | ✅ |
| Telegram notification, failure-safe, no duplicates | `phase6` (deliberately invalid token) | ✅ |
| Mobile responsiveness | `responsive` | ✅ |
| Database security (RLS) | `rls-check`, `rls-roles` | ✅ |

---

## 4. Security review

- **Secrets:**
  - The service-role key is used only in 4 server-only modules, guarded by `import "server-only"`.
  - The Telegram token is kept in Supabase Vault and is never returned to the browser (the test checks the page HTML).
  - `.env.local` is gitignored, and the repository was scanned for keys before every push.
- **AuthZ:**
  - Every admin server action goes through `runAction(permission)`; the only exceptions are `signIn`, `signOut` and the public inquiry form, by design.
  - RLS enforces the same rules again in the database (138/138).
  - DB triggers block privilege escalation and protect the last super admin.
- **XSS:**
  - Rich text is sanitized with an allow-list on save (unit-tested).
  - JSON-LD is escaped.
  - The CSV export is protected against formula injection.
  - Admin uploads exclude SVG.
- **SSRF** (SEO tools):
  - http/https only on ports 80/443.
  - DNS answers are checked at connect time; private, loopback, link-local, metadata, CGNAT and multicast addresses are blocked, including a DNS name that resolves to 127.0.0.1.
- **Abuse limits:**
  - Inquiry form: 5 per 10 minutes per IP, plus honeypot and time trap.
  - SEO tools: daily per-IP limits.
  - Cron endpoint: bearer secret with timing-safe comparison.
  - Login: Supabase Auth rate limits.
- **Cookies and headers:**
  - httpOnly session cookie; nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy, HSTS.
- **Not done / accepted:**
  - **No Content-Security-Policy yet.** A strict CSP needs per-request nonces, which conflicts with prerendered pages; it is recommended at the hosting/CDN level.
  - `npm audit` reports 3 moderate issues in `css-what` (via `node-html-parser`). These are only exploitable with attacker-supplied CSS selectors, and the app uses fixed selectors only.

---

## 5. Responsive testing
14 public URLs and 6 admin URLs at 375 px (mobile), 768 px (tablet) and 1440 px (desktop). Each check covers:
- no horizontal overflow
- no JavaScript errors
- an H1 on every public page

Result: **60/60 pass.** The only failure in the first run (robots.txt generator overflowing on mobile) was fixed (bug #8).

---

## 6. Lighthouse (production build, local)
| Page | Device | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|---|
| / | mobile | 95 | 96 | 100 | 100 | 0.9 s | 0 |
| / | desktop | 100 | 96 | 100 | 100 | 0.3 s | 0 |
| /services/seo | mobile | 98 | 96 | 100 | 100 | 0.9 s | 0 |
| /services/seo | desktop | 100 | 96 | 100 | 100 | 0.3 s | 0 |
| /blog/technical-seo-checklist | mobile | 98 | 96 | 100 | 100 | 0.9 s | 0 |
| /blog/technical-seo-checklist | desktop | 100 | 96 | 100 | 100 | 0.3 s | 0 |
| /get-started | mobile | 97 | 96 | 100 | 100 | 0.9 s | 0 |
| /get-started | desktop | 100 | 96 | 100 | 100 | 0.3 s | 0 |
| /tools/seo-score-checker | mobile | 99 | 96 | 100 | 100 | 0.9 s | 0 |
| /tools/seo-score-checker | desktop | 100 | 96 | 100 | 100 | 0.3 s | 0 |

The first-ever mobile run of the blog post scored 38 because it caught the page while it was regenerating; repeat runs score 97–98.

**Color contrast (decision needed):**
- The brand orange `#f55925` with white text is 3.3:1, and the teal `#1ea8aa` highlight words fall below 3:1 on light backgrounds.
- WCAG AA requires 4.5:1 for normal text.
- These colors were kept on purpose because they match the reference design.
- Darker variants (for example orange `#d9480f`, teal `#0f7f81`) would pass. They can be changed any time in **Admin → Website Settings → Brand colours**.

---

## 7. Test-suite notes
- On the first full run, 3 Phase 6 checks failed because the test bot submitted the form within 1 s, so the new 2-second spam trap correctly flagged it (stored as rejected, no alert). The test now waits like a person. All 12 pass.
- The scheduling suite inserts rows straight into the database; its "before" check no longer assumes the already-cached homepage knows about them.
- The suites now exit non-zero on any failure, so the runner summary is always accurate.

## 8. Known limitations
- A new or removed page/redirect and maintenance mode take effect within about 10 seconds (proxy route cache).
- PageSpeed analysis needs a free `GOOGLE_PAGESPEED_API_KEY`; Google rejects keyless requests.
- Paid-data tools (keyword research, backlinks, competitor analysis, rank tracking, AI assistant, AI visibility) are "coming soon" until a provider is chosen.
- Telegram was verified with an invalid token (the failure path). A live delivery test needs the client's bot token.
- Supabase Auth rate-limits sign-ins per IP. Running every E2E suite back-to-back can hit it, so the runner pauses between suites.
