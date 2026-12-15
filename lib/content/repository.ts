/**
 * Content repository — the ONLY place the public site reads content from.
 * Backed by Supabase through the anonymous client (RLS: published/enabled rows only).
 *
 * Every function is cached with `use cache` and tagged; admin server actions call
 * updateTag(<tag>) after a change so the public site updates immediately, without a redeploy.
 */
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "@/lib/supabase/public";
import { seedSettings } from "./seed/settings";
import {
  BLOG_COLUMNS, PAGE_COLUMNS, toMenu, toOffer, toPage, toPost, toSettings, toSocial, toTool,
} from "./mappers";
import type { BlogCategory, BlogPost, BlogTag, MenuItem, NavigationMenu, Offer, Page, SeoTool, SocialLink, WebsiteSettings } from "./types";

export { TAGS } from "./tags";
import { TAGS } from "./tags";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Untyped client (no generated DB types yet): rows are mapped to domain types in ./mappers.
type Row = Record<string, any>;
type Res = { data: unknown; error: { message: string } | null };
function many(res: Res, what: string): Row[] {
  if (res.error) throw new Error(`Failed to load ${what}: ${res.error.message}`);
  return (res.data as Row[]) ?? [];
}
function one(res: Res, what: string): Row | null {
  if (res.error) throw new Error(`Failed to load ${what}: ${res.error.message}`);
  return (res.data as Row | null) ?? null;
}

export async function getSettings(): Promise<WebsiteSettings> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("hours");
  try {
    const rows = many(await publicClient().from("website_settings").select("key, value"), "settings");
    return toSettings(rows);
  } catch (err) {
    console.error("getSettings fallback:", err);
    return structuredClone(seedSettings);
  }
}

export async function getMenu(location: NavigationMenu["location"]): Promise<MenuItem[]> {
  "use cache";
  cacheTag(TAGS.menus);
  cacheLife("hours");
  const row = one(
    await publicClient().from("navigation_menus").select("location, items, is_enabled").eq("location", location).eq("is_enabled", true).maybeSingle(),
    "menu",
  );
  return row ? toMenu(row).items : [];
}

export async function getSocialLinks(): Promise<SocialLink[]> {
  "use cache";
  cacheTag(TAGS.social);
  cacheLife("hours");
  const rows = many(await publicClient().from("social_links").select("*").eq("is_enabled", true).order("sort_order"), "social links");
  return rows.map(toSocial);
}

/** Page with enabled sections, or a disabled/missing marker for the route to act on. */
export async function getPageBySlug(
  slug: string,
): Promise<{ kind: "ok"; page: Page } | { kind: "disabled"; page: Page } | { kind: "missing" }> {
  "use cache";
  cacheTag(TAGS.pages, TAGS.page(slug));
  cacheLife("hours");
  const db = publicClient();
  const row = one(await db.from("pages").select(PAGE_COLUMNS).eq("slug", slug).eq("status", "published").maybeSingle(), "page");
  if (!row) return { kind: "missing" };
  if (!row.is_enabled) return { kind: "disabled", page: toPage(row) };
  const sections = many(
    await db.from("page_sections").select("id, type, data, style, is_enabled, sort_order").eq("page_id", row.id).eq("is_enabled", true).order("sort_order"),
    "sections",
  );
  return { kind: "ok", page: toPage(row, sections) };
}

export async function getPublicPageSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheTag(TAGS.pages);
  cacheLife("hours");
  const rows = many(
    await publicClient().from("pages").select("slug, updated_at").eq("status", "published").eq("is_enabled", true).eq("robots", "index"),
    "page slugs",
  );
  return rows.map((r) => ({ slug: r.slug as string, updatedAt: r.updated_at as string }));
}

/* ---------- Blog ---------- */
export interface PostQuery {
  page?: number;
  perPage?: number;
  category?: string; // slug
  tag?: string; // slug
  q?: string;
  featuredOnly?: boolean;
}

async function tagMap(ids: string[]) {
  if (!ids.length) return new Map<string, string[]>();
  const rows = many(await publicClient().from("blog_post_tags").select("blog_id, tag_id").in("blog_id", ids), "post tags");
  const m = new Map<string, string[]>();
  for (const r of rows) m.set(r.blog_id, [...(m.get(r.blog_id) ?? []), r.tag_id]);
  return m;
}

export async function getPosts(query: PostQuery = {}): Promise<{ items: BlogPost[]; total: number; page: number; totalPages: number }> {
  "use cache";
  cacheTag(TAGS.blog);
  cacheLife("minutes"); // scheduled posts appear within minutes
  const { page = 1, perPage = 9, category, tag, q, featuredOnly } = query;
  const db = publicClient();
  let req = db.from("blogs").select(BLOG_COLUMNS, { count: "exact" }).lte("published_at", new Date().toISOString()).in("status", ["published", "scheduled"]);

  if (category) {
    const c = one(await db.from("blog_categories").select("id").eq("slug", category).maybeSingle(), "category");
    if (!c) return { items: [] as BlogPost[], total: 0, page, totalPages: 1 };
    req = req.eq("category_id", c.id);
  }
  if (tag) {
    const t = one(await db.from("blog_tags").select("id").eq("slug", tag).maybeSingle(), "tag");
    if (!t) return { items: [] as BlogPost[], total: 0, page, totalPages: 1 };
    const ids = many(await db.from("blog_post_tags").select("blog_id").eq("tag_id", t.id), "tag posts").map((r) => r.blog_id);
    if (!ids.length) return { items: [] as BlogPost[], total: 0, page, totalPages: 1 };
    req = req.in("id", ids);
  }
  if (q) req = req.textSearch("search_vector", q, { type: "websearch", config: "english" });
  if (featuredOnly) req = req.eq("is_featured", true);

  const from = (page - 1) * perPage;
  const res = await req.order("published_at", { ascending: false }).range(from, from + perPage - 1);
  const rows = many(res, "posts");
  const tags = await tagMap(rows.map((r) => r.id));
  const total = res.count ?? rows.length;
  return {
    items: rows.map((r) => toPost(r, tags.get(r.id))),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheTag(TAGS.blog);
  cacheLife("minutes");
  const row = one(
    await publicClient().from("blogs").select(BLOG_COLUMNS).eq("slug", slug).in("status", ["published", "scheduled"]).lte("published_at", new Date().toISOString()).maybeSingle(),
    "post",
  );
  if (!row) return null;
  const tags = await tagMap([row.id]);
  return toPost(row, tags.get(row.id));
}

export async function getRelatedPosts(post: BlogPost, limit = 3): Promise<BlogPost[]> {
  "use cache";
  cacheTag(TAGS.blog);
  cacheLife("minutes");
  const { items } = await getPosts({ perPage: 50 });
  const all = items.filter((p) => p.id !== post.id);
  const manual = (post.relatedIds ?? []).map((rid) => all.find((p) => p.id === rid)).filter(Boolean) as BlogPost[];
  const scored = all
    .filter((p) => !manual.includes(p))
    .map((p) => ({ p, score: (p.categoryId === post.categoryId ? 2 : 0) + p.tagIds.filter((t) => post.tagIds.includes(t)).length }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
  return [...manual, ...scored].slice(0, limit);
}

export async function getCategories(): Promise<BlogCategory[]> {
  "use cache";
  cacheTag(TAGS.blog);
  cacheLife("hours");
  return many(await publicClient().from("blog_categories").select("id, name, slug, description").order("sort_order"), "categories").map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
  }));
}

export async function getTags(): Promise<BlogTag[]> {
  "use cache";
  cacheTag(TAGS.blog);
  cacheLife("hours");
  return many(await publicClient().from("blog_tags").select("id, name, slug").order("name"), "tags").map((t) => ({ id: t.id, name: t.name, slug: t.slug }));
}

/* ---------- Offers ---------- */
/** Active offers inside their start/end window (enforced by RLS too), highest priority first. */
export async function getActiveOffers(placement?: Offer["placement"]): Promise<Offer[]> {
  "use cache";
  cacheTag(TAGS.offers);
  cacheLife("minutes"); // expiry takes effect within minutes even without a publish event
  const now = new Date().toISOString();
  let req = publicClient().from("offers").select("*").eq("is_active", true).lte("starts_at", now).gt("ends_at", now);
  if (placement) req = req.eq("placement", placement);
  return many(await req.order("priority", { ascending: false }), "offers").map(toOffer);
}

/** Current year, cached daily (direct Date access in components blocks prerendering). */
export async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/* ---------- SEO tools ---------- */
export async function getTools(): Promise<SeoTool[]> {
  "use cache";
  cacheTag(TAGS.tools);
  cacheLife("hours");
  return many(await publicClient().from("seo_tools").select("*").eq("is_enabled", true).order("sort_order"), "tools").map(toTool);
}

export async function getToolBySlug(slug: string): Promise<SeoTool | null> {
  "use cache";
  cacheTag(TAGS.tools);
  cacheLife("hours");
  const row = one(await publicClient().from("seo_tools").select("*").eq("slug", slug).eq("is_enabled", true).maybeSingle(), "tool");
  return row ? toTool(row) : null;
}
