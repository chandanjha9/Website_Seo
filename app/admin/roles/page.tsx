import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { RolesMatrix } from "./RolesMatrix";

export const metadata = { title: "Roles & Permissions" };

export default async function RolesPage() {
  const staff = await requirePage("roles.manage");
  const db = await serverClient();
  const [{ data: roles }, { data: perms }, { data: links }] = await Promise.all([
    db.from("roles").select("id, name, label, description, is_admin_role, is_system").order("is_system", { ascending: false }).order("label"),
    db.from("permissions").select("id, key, module, description").order("module").order("key"),
    db.from("role_permissions").select("role_id, permission_id"),
  ]);
  return (
    <>
      <PageHeader title="Roles & Permissions" description="Control exactly what each role can see and do. Permissions are enforced in the app and again by database security (RLS)." />
      <RolesMatrix roles={roles ?? []} perms={perms ?? []} links={links ?? []} iAmSuper={staff.role?.name === "super_admin"} />
    </>
  );
}
