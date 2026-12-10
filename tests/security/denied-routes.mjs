/** Verifies forbidden admin routes return only a redirect (no module data) for a low-privilege role. */
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: role } = await svc.from("roles").select("id").eq("name", "viewer").single();
const email = `qa-deny-${Date.now()}@rankvista-qa.dev`, password = randomBytes(12).toString("base64url") + "a9#";
const { data: u } = await svc.auth.admin.createUser({ email, password, email_confirm: true });
await svc.from("profiles").insert({ id: u.user.id, email, full_name: "QA viewer", role_id: role.id });
const { data: someUser } = await svc.from("profiles").select("email").neq("id", u.user.id).limit(1).single();
const b = await chromium.launch({ channel: "msedge" });
const p = await (await b.newContext()).newPage();
await p.goto("http://localhost:3100/staff-access"); await p.fill("#email", email); await p.fill("#password", password); await p.click("button[type=submit]");
await p.waitForURL(/\/admin$/, { timeout: 45000 });
const cookie = (await p.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
for (const route of ["/admin/users", "/admin/backup", "/admin/settings"]) {
  const res = await fetch("http://localhost:3100" + route, { headers: { cookie }, redirect: "manual" });
  const html = await res.text();
  console.log(route, "HTTP", res.status, "| has redirect instruction:", /denied=1/.test(html), "| leaks other user email:", html.includes(someUser.email), "| has module heading:", /User Management|Backup &amp; Database|Website Settings/.test(html));
  await p.goto("http://localhost:3100" + route);
  await p.waitForURL(/denied=1/, { timeout: 10000 }).catch(() => {});
  console.log("   browser ends at:", new URL(p.url()).pathname + new URL(p.url()).search);
}
await b.close();
await svc.auth.admin.deleteUser(u.user.id);
