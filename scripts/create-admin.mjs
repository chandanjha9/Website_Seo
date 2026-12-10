/**
 * Creates the first Super Admin (or any user) — run it yourself so the password never leaves your machine.
 *
 *   node --env-file=.env.local scripts/create-admin.mjs --email you@company.com --name "Your Name"
 *   node --env-file=.env.local scripts/create-admin.mjs --email staff@company.com --name "Staff" --role content_editor
 *
 * A strong random password is generated and printed ONCE in your terminal. Change it after first login.
 */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const email = (args.email ?? "").trim().toLowerCase();
const name = (args.name ?? "").trim();
const roleName = (args.role ?? "super_admin").trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin.mjs --email you@company.com --name "Your Name" [--role super_admin]');
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: role, error: roleErr } = await db.from("roles").select("id, label").eq("name", roleName).single();
if (roleErr || !role) {
  console.error(`Role "${roleName}" not found.`);
  process.exit(1);
}

// 20 chars from an unambiguous alphabet + guaranteed digit/symbol
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const password = Array.from(randomBytes(18), (b) => alphabet[b % alphabet.length]).join("") + "#7";

const { data: created, error: createErr } = await db.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: name },
});
if (createErr || !created.user) {
  console.error(`Could not create user: ${createErr?.message}`);
  process.exit(1);
}

const { error: profErr } = await db.from("profiles").insert({ id: created.user.id, email, full_name: name, role_id: role.id, is_active: true });
if (profErr) {
  await db.auth.admin.deleteUser(created.user.id); // roll back
  console.error(`Could not create profile: ${profErr.message}`);
  process.exit(1);
}

console.log("\n✅ User created");
console.log(`   Name:     ${name}`);
console.log(`   Email:    ${email}`);
console.log(`   Role:     ${role.label}`);
console.log(`   Password: ${password}`);
console.log("\n   Save this password now — it is not stored anywhere else. Change it after first login.");
console.log(`   Sign in:  ${roleName === "super_admin" || roleName === "admin" ? "/control-panel-access" : "/staff-access"}\n`);
