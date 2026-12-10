import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { UsersManager } from "./UsersManager";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  const staff = await requirePage("users.manage");
  const db = await serverClient();
  const [{ data: users }, { data: roles }] = await Promise.all([
    db.from("profiles").select("id, full_name, email, phone, is_active, last_login_at, created_at, role_id").order("created_at"),
    db.from("roles").select("id, name, label").order("is_system", { ascending: false }).order("label"),
  ]);
  return (
    <>
      <PageHeader title="User Management" description="Only administrators create accounts — there is no public registration. Staff sign in at /staff-access, admins at /control-panel-access." />
      <UsersManager users={users ?? []} roles={roles ?? []} meId={staff.id} iAmSuper={staff.role?.name === "super_admin"} />
    </>
  );
}
