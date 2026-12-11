/**
 * App-level RBAC: for every role, sign in through the real login page and open every admin route.
 * Expected: allowed routes render; forbidden routes bounce to /admin?denied=1; the sidebar lists
 * exactly the allowed modules; admin-only roles may use /control-panel-access, others may not.
 *   node --env-file=.env.local tests/e2e/role-routes.mjs [baseUrl]
 */
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

const BASE = process.argv[2] ?? "http://localhost:3100";
const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ROUTES = [
  ["/admin/pages", "pages.view"], ["/admin/homepage", "pages.view"], ["/admin/pages/new", "pages.edit"], ["/admin/header-footer", "settings.manage"], ["/admin/popup", "settings.manage"],
  ["/admin/menus", "menus.manage"], ["/admin/media", "media.manage"], ["/admin/blog", "blog.view"], ["/admin/blog/new", "blog.edit"], ["/admin/blog/categories", "blog.edit"],
  ["/admin/offers", "offers.manage"], ["/admin/seo-tools", "seo_tools.manage"], ["/admin/seo-settings", "seo_settings.manage"], ["/admin/redirects", "redirects.manage"],
  ["/admin/inquiries", "inquiries.view"], ["/admin/clients", "clients.view"], ["/admin/clients/new", "clients.edit"], ["/admin/whatsapp", "whatsapp.manage"],
  ["/admin/social", "social.manage"], ["/admin/telegram", "telegram.manage"], ["/admin/notifications", "notifications.manage"], ["/admin/users", "users.manage"],
  ["/admin/roles", "roles.manage"], ["/admin/settings", "settings.manage"], ["/admin/activity", "activity.view"], ["/admin/backup", "backup.manage"], ["/admin/account", null],
];

const { data: roles } = await svc.from("roles").select("id, name, is_admin_role");
const { data: rp } = await svc.from("role_permissions").select("role_id, permissions(key)");
const { data: all } = await svc.from("permissions").select("key");
const browser = await chromium.launch({ channel: "msedge" });
const tag = Date.now();
const users = [];
const lines = [];
let pass = 0, total = 0;
const record = (ok, msg) => { total++; if (ok) pass++; else lines.push(`FAIL ${msg}`); };

try {
  for (const role of roles) {
    const perms = role.name === "super_admin" ? new Set(all.map((p) => p.key)) : new Set(rp.filter((x) => x.role_id === role.id).map((x) => x.permissions.key));
    const email = `qa-route-${role.name}-${tag}@rankvista-qa.dev`;
    const password = randomBytes(12).toString("base64url") + "a9#";
    const { data: u } = await svc.auth.admin.createUser({ email, password, email_confirm: true });
    users.push(u.user.id);
    await svc.from("profiles").insert({ id: u.user.id, email, full_name: `QA ${role.name}`, role_id: role.id });

    const page = await (await browser.newContext()).newPage();
    // Admin login page: only admin roles may use it.
    await page.goto(BASE + "/control-panel-access", { waitUntil: "networkidle" });
    await page.fill("#email", email); await page.fill("#password", password); await page.click("button[type=submit]");
    await page.waitForFunction(() => location.pathname === "/admin" || document.querySelector("[role=alert]"), null, { timeout: 45000 });
    const adminLoginWorked = new URL(page.url()).pathname === "/admin";
    record(adminLoginWorked === role.is_admin_role, `${role.name}: admin login ${adminLoginWorked ? "allowed" : "refused"}`);
    if (!adminLoginWorked) {
      await page.goto(BASE + "/staff-access", { waitUntil: "networkidle" });
      await page.fill("#email", email); await page.fill("#password", password); await page.click("button[type=submit]");
      await page.waitForURL(/\/admin$/, { timeout: 45000 });
    }
    for (const [route, perm] of ROUTES) {
      await page.goto(BASE + route);
      const shouldAllow = perm === null || perms.has(perm);
      // A denial is a streamed server redirect: give the client a moment to follow it.
      await page.waitForURL(/denied=1/, { timeout: shouldAllow ? 1500 : 15000 }).catch(() => {});
      const denied = /denied=1/.test(page.url());
      // /admin/homepage opens the homepage in the page editor by design.
      const landed = new URL(page.url()).pathname;
      const sameRoute = landed === route || (route === "/admin/homepage" && /^\/admin\/pages\/[0-9a-f-]{36}$/.test(landed));
      record(denied !== shouldAllow && (denied || sameRoute), `${role.name}: ${route} → ${denied ? "denied" : new URL(page.url()).pathname} (expected ${shouldAllow ? "allow" : "deny"})`);
    }
    await page.goto(BASE + "/admin");
    const navText = await page.locator("aside nav").innerText();
    for (const label of ["Users", "Inquiries", "Pages & Content", "Redirects", "Backup & Database"]) {
      const perm = { Users: "users.manage", Inquiries: "inquiries.view", "Pages & Content": "pages.view", Redirects: "redirects.manage", "Backup & Database": "backup.manage" }[label];
      record(navText.includes(label) === perms.has(perm), `${role.name}: sidebar "${label}" ${navText.includes(label) ? "shown" : "hidden"}`);
    }
    console.log(`${role.name.padEnd(15)} done`);
    await page.context().close();
  }
} finally {
  await browser.close();
  for (const id of users) await svc.auth.admin.deleteUser(id);
}
console.log(lines.join("\n"));
console.log(`\nTOTAL: ${pass}/${total} pass`);
process.exitCode = pass === total ? 0 : 1;
