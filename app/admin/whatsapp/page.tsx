import { requirePage } from "@/lib/auth/dal";
import { PageHeader } from "@/components/admin/ui";
import { SettingsCards } from "@/lib/admin/settings-page";

export const metadata = { title: "WhatsApp" };

export default async function WhatsAppPage() {
  const staff = await requirePage("whatsapp.manage");
  return (
    <>
      <PageHeader title="WhatsApp Settings" description="Number, default message, floating button and per-page overrides. Links are generated as properly encoded wa.me URLs." />
      <SettingsCards staff={staff} keys={["whatsapp"]} />
    </>
  );
}
