import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";

/**
 * Data Access Layer for staff auth. Every admin page and server action goes through
 * getStaff()/requirePermission(); RLS enforces the same rules again in the database.
 */
export interface Staff {
  id: string;
  email: string;
  fullName: string;
  role: { id: string; name: string; label: string; isAdminRole: boolean } | null;
  permissions: Set<string>;
}

export const getStaff = cache(async (): Promise<Staff | null> => {
  const db = await serverClient();
  const { data: claims } = await db.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return null;
  const { data: profile } = await db
    .from("profiles")
    .select("id, email, full_name, is_active, roles(id, name, label, is_admin_role)")
    .eq("id", uid)
    .maybeSingle();
  if (!profile || !profile.is_active) return null;
  const { data: perms } = await db.rpc("my_permissions");
  const role = profile.roles as unknown as { id: string; name: string; label: string; is_admin_role: boolean } | null;
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name || profile.email,
    role: role ? { id: role.id, name: role.name, label: role.label, isAdminRole: role.is_admin_role } : null,
    permissions: new Set((perms as string[] | null) ?? []),
  };
});

/** For pages: redirects to login if signed out, or to the dashboard if the permission is missing. */
export async function requirePage(permission?: string): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/staff-access");
  if (permission && !staff.permissions.has(permission)) redirect("/admin?denied=1");
  return staff;
}

export class PermissionError extends Error {}

/** For server actions: throws instead of redirecting. */
export async function requireAction(permission: string): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) throw new PermissionError("Your session has expired. Please sign in again.");
  if (!staff.permissions.has(permission)) throw new PermissionError(`You don't have permission (${permission}).`);
  return staff;
}
