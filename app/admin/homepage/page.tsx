import { redirect } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader } from "@/components/admin/ui";

/** Homepage management = the page editor for the page with slug "". */
export default async function HomepageRedirect() {
  await requirePage("pages.view");
  const db = await serverClient();
  const { data } = await db.from("pages").select("id").eq("slug", "").maybeSingle();
  if (data) redirect(`/admin/pages/${data.id}`);
  return (
    <>
      <PageHeader title="Homepage" />
      <EmptyState title="No homepage found" text="Create a page with an empty URL slug to act as the homepage." />
    </>
  );
}
