import { ExternalLink } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { PageHeader } from "@/components/admin/ui";
import { SettingsCards } from "@/lib/admin/settings-page";

export const metadata = { title: "Popup" };

export default async function PopupPage() {
  const staff = await requirePage("settings.manage");
  return (
    <>
      <PageHeader
        title="Website popup"
        description="The centred popup visitors see on the website. Leads from its form appear in Inquiries, with the page it was shown on."
        actions={
          <a href="/?popup=preview" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-dark hover:underline">
            Preview popup <ExternalLink className="size-3.5" />
          </a>
        }
      />
      <SettingsCards staff={staff} keys={["popup"]} />
    </>
  );
}
