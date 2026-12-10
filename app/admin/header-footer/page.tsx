import Link from "next/link";
import { requirePage } from "@/lib/auth/dal";
import { PageHeader } from "@/components/admin/ui";
import { SettingsCards } from "@/lib/admin/settings-page";

export const metadata = { title: "Header & Footer" };

export default async function HeaderFooterPage() {
  const staff = await requirePage("settings.manage");
  return (
    <>
      <PageHeader
        title="Header & Footer"
        description="Top bar, header buttons and footer text. Navigation links are edited in Menus; social icons in Social Media."
        actions={<Link href="/admin/menus" className="text-sm font-medium text-primary-dark hover:underline">Edit menus →</Link>}
      />
      <SettingsCards staff={staff} keys={["top_bar", "header_ctas", "footer"]} />
    </>
  );
}
