import { requirePage } from "@/lib/auth/dal";
import { PageHeader } from "@/components/admin/ui";
import { SettingsCards } from "@/lib/admin/settings-page";

export const metadata = { title: "Website Settings" };

export default async function SettingsPage() {
  const staff = await requirePage("settings.manage");
  return (
    <>
      <PageHeader title="Website Settings" description="Name, logo, colours, contact details, analytics and maintenance mode. Changes go live as soon as you save." />
      <SettingsCards staff={staff} keys={["general", "branding", "contact", "analytics", "maintenance"]} />
    </>
  );
}
