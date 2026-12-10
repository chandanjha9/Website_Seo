"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { cleanHtml } from "@/lib/admin/sanitize";
import { TAGS } from "@/lib/content/tags";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
const urlish = z.string().max(500).refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v), "Canonical must be a path or http(s) URL");

const schema = z.object({
  title: z.string().trim().min(3, "Title is required").max(200),
  slug: z.string().trim().max(100).default(""),
  excerpt: z.string().max(500).default(""),
  content_html: z.string().max(200_000).default(""),
  featured_image: z.object({ url: z.string(), alt: z.string().default(""), width: z.number().optional(), height: z.number().optional() }).nullable().optional(),
  category_id: z.string().uuid().or(z.literal("")).default(""),
  tags: z.array(z.string().trim().max(50)).max(15).default([]),
  author_name: z.string().max(100).default(""),
  author_role: z.string().max(100).default(""),
  status: z.enum(["draft", "published", "scheduled"]),
  published_at: z.string().default(""),
  is_featured: z.boolean().default(false),
  seo_title: z.string().max(200).default(""),
  meta_description: z.string().max(400).default(""),
  canonical_url: urlish.default(""),
});

export async function savePost(id: string | null, raw: Record<string, unknown>): Promise<ActionResult<{ id?: string }>> {
  const wantsLive = raw.status === "published" || raw.status === "scheduled";
  return runAction(wantsLive ? "blog.publish" : "blog.edit", async (staff) => {
    const p = schema.safeParse(raw);
    if (!p.success) throw new Error(p.error.issues[0].message);
    const v = p.data;
    const slug = v.slug ? v.slug.toLowerCase() : slugify(v.title);
    if (!SLUG.test(slug)) throw new Error("Slug may only contain lowercase letters, numbers and hyphens.");
    const html = cleanHtml(v.content_html);
    const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;

    let status = v.status;
    let publishedAt: string | null = v.published_at ? new Date(v.published_at).toISOString() : null;
    if (status !== "draft") {
      publishedAt ??= new Date().toISOString();
      status = Date.parse(publishedAt) > Date.now() ? "scheduled" : "published";
    }

    const row = {
      title: v.title, slug, excerpt: v.excerpt, content_html: html, featured_image: v.featured_image?.url ? v.featured_image : null,
      category_id: v.category_id || null, author_name: v.author_name || staff.fullName, author_role: v.author_role || null,
      status, published_at: publishedAt, is_featured: v.is_featured, seo_title: v.seo_title || null,
      meta_description: v.meta_description || null, canonical_url: v.canonical_url || null, reading_minutes: Math.max(1, Math.round(words / 220)),
    };
    const db = await serverClient();
    let postId = id;
    if (id) check(await db.from("blogs").update(row).eq("id", id));
    else postId = check(await db.from("blogs").insert({ ...row, author_id: staff.id }).select("id").single()).id;

    // Tags: create missing ones, then replace the post's tag links.
    const names = [...new Set(v.tags.map((t) => t.trim()).filter(Boolean))];
    const tagIds: string[] = [];
    for (const name of names) {
      const tslug = slugify(name);
      if (!tslug) continue;
      const existing = (await db.from("blog_tags").select("id").eq("slug", tslug).maybeSingle()).data;
      tagIds.push(existing?.id ?? check(await db.from("blog_tags").insert({ name, slug: tslug }).select("id").single()).id);
    }
    check(await db.from("blog_post_tags").delete().eq("blog_id", postId!));
    if (tagIds.length) check(await db.from("blog_post_tags").insert(tagIds.map((tag_id) => ({ blog_id: postId!, tag_id }))));

    const msg = status === "draft" ? "Draft saved." : status === "scheduled" ? `Scheduled — goes live ${new Date(publishedAt!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST.` : "Published — the post is live.";
    return { message: msg, data: { id: postId! }, tags: [TAGS.blog] };
  });
}

export async function deletePost(id: string): Promise<ActionResult> {
  return runAction("blog.delete", async () => {
    const db = await serverClient();
    check(await db.from("blogs").delete().eq("id", id));
    return { message: "Post deleted.", tags: [TAGS.blog] };
  });
}

const catSchema = z.array(z.object({ id: z.string().optional(), name: z.string().trim().min(1).max(60), slug: z.string().trim().max(60).optional(), description: z.string().max(300).optional() })).max(50);

export async function saveCategories(raw: unknown): Promise<ActionResult> {
  return runAction("blog.edit", async () => {
    const p = catSchema.safeParse(raw);
    if (!p.success) throw new Error("Every category needs a name.");
    const db = await serverClient();
    const existing = (check(await db.from("blog_categories").select("id")) as { id: string }[]).map((c) => c.id);
    const keep = new Set(p.data.filter((c) => c.id).map((c) => c.id));
    const remove = existing.filter((x) => !keep.has(x));
    if (remove.length) check(await db.from("blog_categories").delete().in("id", remove));
    for (const [i, c] of p.data.entries()) {
      const rowData = { name: c.name, slug: c.slug ? slugify(c.slug) : slugify(c.name), description: c.description || null, sort_order: i };
      if (c.id) check(await db.from("blog_categories").update(rowData).eq("id", c.id));
      else check(await db.from("blog_categories").insert(rowData));
    }
    return { message: "Categories saved.", tags: [TAGS.blog] };
  });
}
