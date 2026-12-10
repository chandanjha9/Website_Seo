/**
 * Database-level RBAC test: signs in as a temporary user of EVERY role (anon key + password, exactly
 * like an attacker with valid staff credentials could) and attempts direct table/RPC operations,
 * bypassing the app. Each result is compared with the role's permissions from the database.
 *   node --env-file=.env.local tests/security/rls-roles.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const svc = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const tag = `rls-${Date.now()}`;
const created = { users: [], pages: [], clients: [], inquiries: [], redirects: [], offers: [], blogs: [], media: [] };

// ---- fixtures (service role) ----
const { data: roles } = await svc.from("roles").select("id, name");
const { data: rp } = await svc.from("role_permissions").select("role_id, permissions(key)");
const { data: allPerms } = await svc.from("permissions").select("key");
const permsOf = (role) => role.name === "super_admin" ? new Set(allPerms.map((p) => p.key)) : new Set(rp.filter((x) => x.role_id === role.id).map((x) => x.permissions.key));

const { data: inq } = await svc.from("inquiries").insert({ name: "RLS Test", email: `${tag}@rankvista-qa.dev`, message: "RLS fixture inquiry, ignore." }).select("id").single();
created.inquiries.push(inq.id);
const { data: cli } = await svc.from("clients").insert({ name: `RLS Client ${tag}` }).select("id").single();
created.clients.push(cli.id);
const { data: pg } = await svc.from("pages").insert({ title: "RLS page", slug: `qa-test-${tag}`, status: "draft", draft: { title: "RLS page" } }).select("id").single();
created.pages.push(pg.id);

const rows = [];
for (const role of roles) {
  const perms = permsOf(role);
  const email = `qa-${role.name}-${tag}@rankvista-qa.dev`;
  const password = randomBytes(12).toString("base64url") + "a9#";
  const { data: u, error: ue } = await svc.auth.admin.createUser({ email, password, email_confirm: true });
  if (ue) throw ue;
  created.users.push(u.user.id);
  await svc.from("profiles").insert({ id: u.user.id, email, full_name: `QA ${role.name}`, role_id: role.id });

  const db = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { error: se } = await db.auth.signInWithPassword({ email, password });
  if (se) throw new Error(`sign-in ${role.name}: ${se.message}`);

  const ok = (r) => !r.error && (r.data === null || !Array.isArray(r.data) || r.data.length > 0);
  const can = (k) => perms.has(k);
  const checks = [
    ["read clients", can("clients.view"), async () => ok(await db.from("clients").select("id").eq("id", cli.id))],
    ["create client", can("clients.edit"), async () => { const r = await db.from("clients").insert({ name: `x ${tag}` }).select("id"); if (r.data?.[0]) created.clients.push(r.data[0].id); return ok(r); }],
    ["delete client", can("clients.delete"), async () => { const { data: c } = await svc.from("clients").insert({ name: `del ${tag}` }).select("id").single(); created.clients.push(c.id); return ok(await db.from("clients").delete().eq("id", c.id).select("id")); }],
    ["read inquiries", can("inquiries.view"), async () => ok(await db.from("inquiries").select("id").eq("id", inq.id))],
    ["update inquiry", can("inquiries.edit"), async () => ok(await db.from("inquiries").update({ status: "contacted" }).eq("id", inq.id).select("id"))],
    ["edit footer setting", can("settings.manage"), async () => { const { data: cur } = await svc.from("website_settings").select("value").eq("key", "footer").single(); return ok(await db.from("website_settings").update({ value: cur.value }).eq("key", "footer").select("key")); }],
    ["edit whatsapp setting", can("whatsapp.manage"), async () => { const { data: cur } = await svc.from("website_settings").select("value").eq("key", "whatsapp").single(); return ok(await db.from("website_settings").update({ value: cur.value }).eq("key", "whatsapp").select("key")); }],
    ["toggle maintenance", can("maintenance.toggle"), async () => { const { data: cur } = await svc.from("website_settings").select("value").eq("key", "maintenance").single(); return ok(await db.from("website_settings").update({ value: cur.value }).eq("key", "maintenance").select("key")); }],
    ["create redirect", can("redirects.manage"), async () => { const r = await db.from("redirects").insert({ source_path: `/qa-${role.name}-${tag}`, destination: "/about" }).select("id"); if (r.data?.[0]) created.redirects.push(r.data[0].id); return ok(r); }],
    ["save page draft", can("pages.edit"), async () => ok(await db.from("pages").update({ draft_updated_at: new Date().toISOString() }).eq("id", pg.id).select("id"))],
    ["publish page (rpc)", can("pages.publish"), async () => !(await db.rpc("publish_page", { p_page_id: pg.id })).error],
    ["create offer", can("offers.manage"), async () => { const r = await db.from("offers").insert({ title: `o ${tag}`, starts_at: "2030-01-01", ends_at: "2030-02-01", is_active: false }).select("id"); if (r.data?.[0]) created.offers.push(r.data[0].id); return ok(r); }],
    ["create draft post", can("blog.edit"), async () => { const r = await db.from("blogs").insert({ title: `b ${tag}`, slug: `b-${role.name.replace(/_/g, "-")}-${tag}`, status: "draft" }).select("id"); if (r.data?.[0]) created.blogs.push(r.data[0].id); return ok(r); }],
    ["publish post directly", can("blog.edit") && can("blog.publish"), async () => { const r = await db.from("blogs").insert({ title: `p ${tag}`, slug: `p-${role.name.replace(/_/g, "-")}-${tag}`, status: "published", published_at: "2030-01-01" }).select("id"); if (r.data?.[0]) created.blogs.push(r.data[0].id); return ok(r); }],
    ["read activity log", can("activity.view"), async () => { const r = await db.from("activity_logs").select("id").limit(1); return ok(r); }],
    ["edit roles", can("roles.manage"), async () => { const { data: v } = await svc.from("roles").select("id, description").eq("name", "viewer").single(); return ok(await db.from("roles").update({ description: v.description }).eq("id", v.id).select("id")); }],
    ["grant itself a permission", can("roles.manage"), async () => { const { data: p } = await svc.from("permissions").select("id").eq("key", "backup.manage").single(); const r = await db.from("role_permissions").upsert({ role_id: role.id, permission_id: p.id }).select("role_id"); if (r.data?.length && !perms.has("backup.manage")) await svc.from("role_permissions").delete().eq("role_id", role.id).eq("permission_id", p.id); return ok(r); }],
    ["promote itself to super_admin", can("users.manage"), async () => { const sup = roles.find((r) => r.name === "super_admin"); const r = await db.from("profiles").update({ role_id: sup.id }).eq("id", u.user.id).select("id"); if (!r.error && r.data?.length) await svc.from("profiles").update({ role_id: role.id }).eq("id", u.user.id); return ok(r); }],
    ["read notification settings", can("notifications.manage") || can("telegram.manage"), async () => ok(await db.from("notification_settings").select("channel"))],
    ["read vault secret (rpc)", false, async () => !(await db.rpc("get_integration_secret", { p_name: "telegram_bot_token" })).error],
    ["upload media file", can("media.manage"), async () => { const path = `qa/${tag}-${role.name}.png`; const r = await db.storage.from("media").upload(path, new Uint8Array([137, 80, 78, 71]), { contentType: "image/png" }); if (!r.error) created.media.push(path); return !r.error; }],
    ["write private backups bucket", can("backup.manage"), async () => { const path = `qa/${tag}-${role.name}.json`; const r = await db.storage.from("private").upload(path, new Uint8Array([123, 125]), { contentType: "application/json" }); if (!r.error) await svc.storage.from("private").remove([path]); return !r.error; }],
    ["edit own name (always allowed)", true, async () => ok(await db.from("profiles").update({ full_name: `QA ${role.name}` }).eq("id", u.user.id).select("id"))],
  ];
  for (const [name, expected, fn] of checks) {
    let actual;
    try { actual = Boolean(await fn()); } catch { actual = false; }
    rows.push({ role: role.name, check: name, expected: expected ? "allow" : "deny", actual: actual ? "allow" : "deny", result: expected === actual ? "PASS" : "FAIL" });
  }
  await db.auth.signOut();
}

// ---- cleanup ----
for (const id of created.users) await svc.auth.admin.deleteUser(id);
await svc.from("inquiries").delete().in("id", created.inquiries);
await svc.from("clients").delete().in("id", created.clients);
await svc.from("pages").delete().in("id", created.pages);
if (created.redirects.length) await svc.from("redirects").delete().in("id", created.redirects);
if (created.offers.length) await svc.from("offers").delete().in("id", created.offers);
if (created.blogs.length) await svc.from("blogs").delete().in("id", created.blogs);
if (created.media.length) await svc.storage.from("media").remove(created.media);

const fails = rows.filter((r) => r.result === "FAIL");
const byRole = Object.groupBy(rows, (r) => r.role);
for (const [role, list] of Object.entries(byRole)) console.log(`${role.padEnd(15)} ${list.filter((r) => r.result === "PASS").length}/${list.length} pass`);
if (fails.length) { console.log("\nFAILURES:"); console.table(fails); }
console.log(`\nTOTAL: ${rows.length - fails.length}/${rows.length} pass (${roles.length} roles × ${rows.length / roles.length} checks)`);
process.exitCode = fails.length ? 1 : 0;
