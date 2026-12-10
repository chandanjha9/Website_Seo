import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { CategoriesEditor } from "./CategoriesEditor";

export const metadata = { title: "Blog categories" };

export default async function CategoriesPage() {
  await requirePage("blog.edit");
  const db = await serverClient();
  const { data } = await db.from("blog_categories").select("id, name, slug, description").order("sort_order");
  return (
    <>
      <PageHeader title="Blog categories" description="Tags are created automatically when you add them to a post." />
      <CategoriesEditor initial={(data ?? []).map((c) => ({ ...c, description: c.description ?? "" }))} />
    </>
  );
}
