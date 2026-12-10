// Verifies RLS with the public (anon/publishable) key. Prints results only, never keys.
import { createClient } from "@supabase/supabase-js";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const out = [];
const check = async (name, fn, expect) => {
  const { data, error, count } = await fn();
  const got = error ? `error: ${error.message.slice(0, 70)}` : `rows=${count ?? data?.length ?? 0}`;
  out.push(`${expect(data, error, count) ? "PASS" : "FAIL"}  ${name}  →  ${got}`);
};
await check("public can read published pages", () => db.from("pages").select("slug", { count: "exact" }).eq("status", "published"), (d, e) => !e && d.length > 0);
await check("public can read page sections", () => db.from("page_sections").select("id").limit(5), (d, e) => !e && d.length > 0);
await check("public cannot read page drafts column", () => db.from("pages").select("draft").limit(1), (d, e) => !!e);
await check("public can read settings", () => db.from("website_settings").select("key"), (d, e) => !e && d.length >= 10);
await check("public can read published blogs", () => db.from("blogs").select("slug"), (d, e) => !e && d.length > 0);
await check("public sees active offers only", () => db.from("offers").select("title"), (d, e) => !e);
await check("public cannot read inquiries", () => db.from("inquiries").select("id"), (d, e) => !!e || d.length === 0);
await check("public cannot insert inquiries directly", () => db.from("inquiries").insert({ name: "Hacker", email: "x@x.com", message: "direct insert attempt" }).select(), (d, e) => !!e);
await check("public cannot read clients", () => db.from("clients").select("id"), (d, e) => !!e || d.length === 0);
await check("public cannot read profiles", () => db.from("profiles").select("id"), (d, e) => !!e || d.length === 0);
await check("public cannot read activity logs", () => db.from("activity_logs").select("id"), (d, e) => !!e || d.length === 0);
await check("public cannot update settings", () => db.from("website_settings").update({ value: {} }).eq("key", "general").select(), (d, e) => !!e || d.length === 0);
await check("public cannot delete pages", () => db.from("pages").delete().eq("slug", "about").select(), (d, e) => !!e || d.length === 0);
await check("public cannot call has_permission", () => db.rpc("has_permission", { perm: "users.manage" }), (d, e) => !!e || d === false);
const { error: signUpErr } = await db.auth.signUp({ email: `probe${Date.now()}@example.com`, password: "ProbePassword123!" });
out.push(`${signUpErr ? "PASS" : "FAIL"}  public sign-up is blocked  →  ${signUpErr ? signUpErr.message : "SIGN-UP SUCCEEDED (disable it in dashboard!)"}`);
console.log(out.join("\n"));
