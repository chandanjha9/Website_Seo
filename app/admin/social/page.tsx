import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { SocialEditor } from "./SocialEditor";

export const metadata = { title: "Social Media" };

export default async function SocialPage() {
  await requirePage("social.manage");
  const db = await serverClient();
  const { data } = await db.from("social_links").select("id, platform, label, url, show_in, is_enabled").order("sort_order");
  return (
    <>
      <PageHeader title="Social Media Settings" description="Add, edit, remove, enable or disable social profiles." />
      <SocialEditor initial={data ?? []} />
    </>
  );
}
