"use server";

import { randomBytes } from "node:crypto";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { check, row, runAction, type ActionResult } from "@/lib/admin/action";
import type { Staff } from "@/lib/auth/dal";

/**
 * User administration uses the service-role client (it must call the Auth admin API), which
 * bypasses RLS and DB triggers — so every rule is enforced here explicitly, after users.manage is checked.
 */
function tempPassword() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(16), (b) => a[b % a.length]).join("") + "#9";
}

type Db = ReturnType<typeof adminClient>;

async function roleOf(db: Db, roleId: string) {
  return row(await db.from("roles").select("id, name").eq("id", roleId).maybeSingle(), "Role");
}

async function targetOf(db: Db, userId: string) {
  return row(await db.from("profiles").select("id, email, is_active, role_id, roles(name)").eq("id", userId).maybeSingle(), "User");
}

const isSuper = (t: { roles: unknown }) => (t.roles as { name: string } | null)?.name === "super_admin";

async function activeSuperCount(db: Db) {
  const sup = row(await db.from("roles").select("id").eq("name", "super_admin").maybeSingle(), "Role");
  const { count } = await db.from("profiles").select("id", { count: "exact", head: true }).eq("role_id", sup.id).eq("is_active", true);
  return count ?? 0;
}

function guardSuper(staff: Staff, targetIsSuper: boolean, newRoleIsSuper = false) {
  if ((targetIsSuper || newRoleIsSuper) && staff.role?.name !== "super_admin") throw new Error("Only a Super Admin can manage Super Admin accounts.");
}

const createSchema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email")),
  full_name: z.string().trim().min(2, "Enter the person's name").max(100),
  phone: z.string().trim().max(30).optional().default(""),
  role_id: z.string().uuid("Choose a role"),
});

export async function createUser(raw: Record<string, unknown>): Promise<ActionResult<{ password?: string }>> {
  return runAction("users.manage", async (staff) => {
    const p = createSchema.safeParse(raw);
    if (!p.success) throw new Error(p.error.issues[0].message);
    const db = adminClient();
    const role = await roleOf(db, p.data.role_id);
    guardSuper(staff, false, role.name === "super_admin");
    const password = tempPassword();
    const { data, error } = await db.auth.admin.createUser({ email: p.data.email, password, email_confirm: true, user_metadata: { full_name: p.data.full_name } });
    if (error || !data.user) throw new Error(error?.message.includes("already") ? "A user with this email already exists." : error?.message ?? "Could not create user");
    const ins = await db.from("profiles").insert({ id: data.user.id, email: p.data.email, full_name: p.data.full_name, phone: p.data.phone || null, role_id: role.id, is_active: true });
    if (ins.error) {
      await db.auth.admin.deleteUser(data.user.id);
      throw new Error(ins.error.message);
    }
    await db.from("activity_logs").insert({ actor_id: staff.id, action: "insert", entity_type: "users", entity_id: data.user.id, summary: p.data.email });
    return { message: "User created. Share the temporary password securely.", data: { password } };
  });
}

const updateSchema = z.object({ full_name: z.string().trim().min(2).max(100), phone: z.string().trim().max(30).optional().default(""), role_id: z.string().uuid(), is_active: z.boolean() });

export async function updateUser(userId: string, raw: Record<string, unknown>): Promise<ActionResult> {
  return runAction("users.manage", async (staff) => {
    const p = updateSchema.safeParse(raw);
    if (!p.success) throw new Error(p.error.issues[0].message);
    const db = adminClient();
    const target = await targetOf(db, userId);
    const newRole = await roleOf(db, p.data.role_id);
    guardSuper(staff, isSuper(target), newRole.name === "super_admin");
    if (userId === staff.id && (!p.data.is_active || newRole.id !== target.role_id)) throw new Error("You can't deactivate yourself or change your own role.");
    if (isSuper(target) && (newRole.name !== "super_admin" || !p.data.is_active) && (await activeSuperCount(db)) <= 1) throw new Error("This is the last active Super Admin.");
    check(await db.from("profiles").update({ full_name: p.data.full_name, phone: p.data.phone || null, role_id: newRole.id, is_active: p.data.is_active }).eq("id", userId));
    // Deactivated users are banned in Auth so existing sessions can't be refreshed.
    if (p.data.is_active !== target.is_active) {
      const { error } = await db.auth.admin.updateUserById(userId, { ban_duration: p.data.is_active ? "none" : "876000h" });
      if (error) throw new Error(error.message);
    }
    await db.from("activity_logs").insert({ actor_id: staff.id, action: "update", entity_type: "users", entity_id: userId, summary: target.email });
    return { message: "User updated." };
  });
}

export async function resetPassword(userId: string): Promise<ActionResult<{ password?: string }>> {
  return runAction("users.manage", async (staff) => {
    const db = adminClient();
    const target = await targetOf(db, userId);
    guardSuper(staff, isSuper(target));
    const password = tempPassword();
    const { error } = await db.auth.admin.updateUserById(userId, { password });
    if (error) throw new Error(error.message);
    await db.from("activity_logs").insert({ actor_id: staff.id, action: "update", entity_type: "users", entity_id: userId, summary: `password reset: ${target.email}` });
    return { message: "Password reset. Share the new temporary password securely.", data: { password } };
  });
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  return runAction("users.manage", async (staff) => {
    if (userId === staff.id) throw new Error("You can't delete your own account.");
    const db = adminClient();
    const target = await targetOf(db, userId);
    guardSuper(staff, isSuper(target));
    if (isSuper(target) && (await activeSuperCount(db)) <= 1) throw new Error("This is the last active Super Admin.");
    const { error } = await db.auth.admin.deleteUser(userId); // profile row cascades
    if (error) throw new Error(error.message);
    await db.from("activity_logs").insert({ actor_id: staff.id, action: "delete", entity_type: "users", entity_id: userId, summary: target.email });
    return { message: "User deleted." };
  });
}
