"use client";

import { EntityForm } from "@/components/admin/EntityForm";
import type { Field } from "@/lib/admin/fields";
import { deletePost, savePost } from "../actions";

export function PostForm({ id, initial, categories, canPublish, canDelete }: { id: string | null; initial: Record<string, unknown>; categories: { value: string; label: string }[]; canPublish: boolean; canDelete: boolean }) {
  const statusOptions = canPublish
    ? [{ value: "draft", label: "Draft (not visible)" }, { value: "published", label: "Published / scheduled (uses publish date)" }]
    : initial.status === "draft"
      ? [{ value: "draft", label: "Draft (an editor with publish rights will publish it)" }]
      : [{ value: "published", label: "Published (saving requires publish permission)" }, { value: "draft", label: "Unpublish to draft" }];
  const fields: Field[] = [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "slug", label: "URL slug (auto from title if empty)", type: "text", placeholder: "my-post-title" },
    { name: "status", label: "Status", type: "select", options: statusOptions },
    { name: "published_at", label: "Publish date & time (future = scheduled)", type: "datetime" },
    { name: "category_id", label: "Category", type: "select", options: [{ value: "", label: "— None —" }, ...categories] },
    { name: "is_featured", label: "Featured post", type: "boolean" },
    { name: "excerpt", label: "Excerpt (shown on cards)", type: "textarea" },
    { name: "featured_image", label: "Featured image", type: "image" },
    { name: "content_html", label: "Content", type: "html" },
    { name: "tags", label: "Tags", type: "strings", placeholder: "Technical SEO\nBeginners" },
    { name: "author_name", label: "Author name", type: "text" },
    { name: "author_role", label: "Author role", type: "text" },
    { name: "seo_title", label: "SEO title (optional)", type: "text" },
    { name: "canonical_url", label: "Canonical URL (optional)", type: "url" },
    { name: "meta_description", label: "Meta description", type: "textarea" },
  ];
  return <EntityForm fields={fields} initial={initial} backHref="/admin/blog" save={(v) => savePost(id, v)} remove={id && canDelete ? () => deletePost(id) : undefined} />;
}
