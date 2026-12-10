"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, row, runAction, type ActionResult } from "@/lib/admin/action";

export async function createRole(raw: Record<string, unknown>): Promise<ActionResult> {
  return runAction("roles.manage", async () => {
    const p = z.object({
      label: z.string().trim().min(2).max(60),
      description: z.string().max(300).optional().default(""),
      is_admin_role: z.boolean().default(false),
    }).safeParse(raw);
    if (!p.success) throw new Error("Enter a role name (2–60 characters).");
    const name = p.data.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/(^_|_$)/g, "").slice(0, 40);
    if (!/^[a-z][a-z0-9_]{1,40}$/.test(name)) throw new Error("Role name must start with a letter.");
    const db = await serverClient();
    check(await db.from("roles").insert({ name, label: p.data.label, description: p.data.description || null, is_admin_role: p.data.is_admin_role }));
    return { message: "Role created. Now tick its permissions." };
  });
}

export async function setRolePermissions(roleId: string, permissionIds: string[]): Promise<ActionResult> {
  return runAction("roles.manage", async (staff) => {
    const db = await serverClient();
    const role = row(await db.from("roles").select("name").eq("id", roleId).maybeSingle(), "Role");
    if (role.name === "super_admin") throw new Error("Super Admin always has every permission.");
    if (role.name === "admin" && staff.role?.name !== "super_admin") throw new Error("Only a Super Admin can change the Admin role.");
    const ids = z.array(z.string().uuid()).max(200).parse(permissionIds);
    check(await db.from("role_permissions").delete().eq("role_id", roleId));
    if (ids.length) check(await db.from("role_permissions").insert(ids.map((permission_id) => ({ role_id: roleId, permission_id }))));
    await db.from("activity_logs").insert({ actor_id: staff.id, action: "update", entity_type: "role_permissions", entity_id: roleId, summary: `${role.name}: ${ids.length} permissions` });
    return { message: "Permissions saved. They apply on the user's next page load." };
  });
}

export async function deleteRole(roleId: string): Promise<ActionResult> {
  return runAction("roles.manage", async () => {
    const db = await serverClient();
    const { count } = await db.from("profiles").select("id", { count: "exact", head: true }).eq("role_id", roleId);
    if ((count ?? 0) > 0) throw new Error("Reassign the users with this role before deleting it.");
    check(await db.from("roles").delete().eq("id", roleId));
    return { message: "Role deleted." };
  });
}
