import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { MenuEditor } from "./MenuEditor";

export const metadata = { title: "Menus" };

export default async function MenusPage() {
  await requirePage("menus.manage");
  const db = await serverClient();
  const { data } = await db.from("navigation_menus").select("location, items, is_enabled");
  const get = (l: string) => data?.find((m) => m.location === l);
  return (
    <>
      <PageHeader title="Menu Management" description="Edit the header mega menu, footer columns and legal links. Use ▲▼ to reorder." />
      <div className="space-y-6">
        <MenuEditor location="header" title="Header menu" initialItems={get("header")?.items ?? []} initialEnabled={get("header")?.is_enabled ?? true} />
        <MenuEditor location="footer" title="Footer columns" initialItems={get("footer")?.items ?? []} initialEnabled={get("footer")?.is_enabled ?? true} />
        <MenuEditor location="legal" title="Legal links" initialItems={get("legal")?.items ?? []} initialEnabled={get("legal")?.is_enabled ?? true} />
      </div>
    </>
  );
}
