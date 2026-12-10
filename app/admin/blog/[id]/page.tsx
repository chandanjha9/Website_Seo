import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { PostForm } from "./PostForm";

export const metadata = { title: "Edit post" };

export default async function PostEdit(props: PageProps<"/admin/blog/[id]">) {
  const { id } = await props.params;
  const staff = await requirePage(id === "new" ? "blog.edit" : "blog.view");
  const db = await serverClient();
  const { data: cats } = await db.from("blog_categories").select("id, name").order("sort_order");
  let initial: Record<string, unknown> = {
    title: "", slug: "", excerpt: "", content_html: "<p></p>", featured_image: null, category_id: "", tags: [], author_name: staff.fullName, author_role: "",
    status: "draft", published_at: "", is_featured: false, seo_title: "", meta_description: "", canonical_url: "",
  };
  let liveSlug: string | null = null;
  if (id !== "new") {
    const { data } = await db.from("blogs").select("*, blog_post_tags(blog_tags(name))").eq("id", id).maybeSingle();
    if (!data) notFound();
    const tags = ((data.blog_post_tags ?? []) as { blog_tags: { name: string } | null }[]).map((t) => t.blog_tags?.name).filter(Boolean);
    initial = Object.fromEntries(Object.entries({ ...data, tags }).filter(([k]) => k !== "blog_post_tags" && k !== "search_vector").map(([k, v]) => [k, v ?? (k === "featured_image" ? null : "")]));
    if (data.status !== "draft") liveSlug = data.slug;
    if (initial.status === "scheduled") initial.status = "published"; // the form uses one "published/scheduled" option
  }
  return (
    <>
      <PageHeader title={id === "new" ? "New blog post" : "Edit blog post"} actions={liveSlug && <a href={`/blog/${liveSlug}`} target="_blank" rel="noopener" className="text-sm text-primary-dark hover:underline">View live ↗</a>} />
      <PostForm
        id={id === "new" ? null : id}
        initial={initial}
        categories={(cats ?? []).map((c) => ({ value: c.id, label: c.name }))}
        canPublish={staff.permissions.has("blog.publish")}
        canDelete={staff.permissions.has("blog.delete")}
      />
    </>
  );
}
