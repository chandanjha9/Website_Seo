import { requirePage } from "@/lib/auth/dal";
import { Card, PageHeader } from "@/components/admin/ui";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const staff = await requirePage();
  return (
    <>
      <PageHeader title="My account" description={`${staff.fullName} · ${staff.email} · ${staff.role?.label ?? "No role"}`} />
      <Card title="Change password" className="max-w-lg"><PasswordForm /></Card>
    </>
  );
}
