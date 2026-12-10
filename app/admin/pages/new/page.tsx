import { requirePage } from "@/lib/auth/dal";
import { Card, PageHeader } from "@/components/admin/ui";
import { NewPageForm } from "./NewPageForm";

export const metadata = { title: "New page" };

export default async function NewPage() {
  await requirePage("pages.edit");
  return (
    <>
      <PageHeader title="Create a new page" description="The page starts as a draft. Add sections, preview, then publish." />
      <Card className="max-w-xl"><NewPageForm /></Card>
    </>
  );
}
