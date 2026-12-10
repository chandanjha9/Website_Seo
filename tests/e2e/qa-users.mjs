/**
 * Creates / deletes temporary QA accounts for the admin E2E test.
 *   node --env-file=.env.local tests/e2e/qa-users.mjs create <creds.json>
 *   node --env-file=.env.local tests/e2e/qa-users.mjs delete <creds.json>
 * Passwords are written only to the given JSON file (never printed).
 */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const [mode, file] = process.argv.slice(2);
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const pw = () => randomBytes(12).toString("base64url") + "a9#";

if (mode === "create") {
  const out = {};
  for (const [key, role] of [["admin", "super_admin"], ["staff", "content_editor"]]) {
    const email = `qa-${key}-${Date.now()}@rankvista-qa.dev`;
    const password = pw();
    const { data: r } = await db.from("roles").select("id").eq("name", role).single();
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw new Error(`createUser ${key}: ${error.message}`);
    const { error: pe } = await db.from("profiles").insert({ id: data.user.id, email, full_name: `QA ${key}`, role_id: r.id });
    if (pe) throw new Error(`profile ${key}: ${pe.message}`);
    out[key] = { id: data.user.id, email, password };
  }
  writeFileSync(file, JSON.stringify(out));
  console.log("QA accounts created:", Object.values(out).map((u) => u.email).join(", "));
} else if (mode === "delete") {
  const creds = JSON.parse(readFileSync(file, "utf8"));
  for (const u of Object.values(creds)) {
    const { error } = await db.auth.admin.deleteUser(u.id);
    console.log(error ? `delete ${u.email}: ${error.message}` : `deleted ${u.email}`);
  }
  // Clean up anything the test may have left behind.
  await db.from("pages").delete().like("slug", "qa-test-%");
  await db.from("redirects").delete().like("source_path", "/qa-%");
  await db.from("inquiries").delete().eq("email", "qa-visitor@rankvista-qa.dev");
  const { data: media } = await db.from("media_assets").select("id, path").like("path", "%qa-pixel%");
  for (const m of media ?? []) {
    await db.storage.from("media").remove([m.path]);
    await db.from("media_assets").delete().eq("id", m.id);
  }
  rmSync(file, { force: true });
  console.log("cleanup done");
}
