import { requirePage } from "@/lib/auth/dal";
import { PageHeader } from "@/components/admin/ui";
import { SettingsCards } from "@/lib/admin/settings-page";

export const metadata = { title: "SEO Settings" };

export default async function SeoSettingsPage() {
  const staff = await requirePage("seo_settings.manage");
  return (
    <>
      <PageHeader title="SEO Settings" description="Site-wide defaults. Per-page titles, descriptions and canonicals are set in each page's SEO tab." />
      <SettingsCards staff={staff} keys={["seo_defaults"]} />
    </>
  );
}
