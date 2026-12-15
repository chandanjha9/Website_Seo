/**
 * Content repository — the ONLY place the public site reads content from.
 * Backed by Supabase through the anonymous client (RLS: published/enabled rows only).
 *
 * Every function is cached with `use cache` and tagged; admin server actions call
 * updateTag(<tag>) after a change so the public site updates immediately, without a redeploy.
 */
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "@/lib/supabase/public";
import { seedCategories, seedPosts, seedTags } from "./seed/blog";
import { seedOffers, seedTools } from "./seed/marketing";
import { seedPages } from "./seed/pages";
import { seedMenus, seedSettings, seedSocialLinks } from "./seed/settings";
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
  try {
    const rows = many(await publicClient().from("website_settings").select("key, value"), "settings");
    cacheLife("hours");
    return toSettings(rows);
  } catch (err) {
    console.error("getSettings fallback:", err);
    cacheLife("seconds");
    return structuredClone(seedSettings);
  }
}

export async function getMenu(location: NavigationMenu["location"]): Promise<MenuItem[]> {
  "use cache";
  cacheTag(TAGS.menus);
  try {
    const row = one(
      await publicClient().from("navigation_menus").select("location, items, is_enabled").eq("location", location).eq("is_enabled", true).maybeSingle(),
      "menu",
    );
    cacheLife("hours");
    return row ? toMenu(row).items : [];
  } catch (err) {
    console.error("getMenu fallback:", err);
    cacheLife("seconds");
    const m = seedMenus.find((x) => x.location === location && x.isEnabled);
    return m ? structuredClone(m.items) : [];
  }
}

export async function getSocialLinks(): Promise<SocialLink[]> {
  "use cache";
  cacheTag(TAGS.social);
  try {
    const rows = many(await publicClient().from("social_links").select("*").eq("is_enabled", true).order("sort_order"), "social links");
    cacheLife("hours");
    return rows.map(toSocial);
  } catch (err) {
    console.error("getSocialLinks fallback:", err);
    cacheLife("seconds");
    return seedSocialLinks.filter((s) => s.isEnabled);
  }
}

/** Page with enabled sections, or a disabled/missing marker for the route to act on. */
export async function getPageBySlug(
  slug: string,
): Promise<{ kind: "ok"; page: Page } | { kind: "disabled"; page: Page } | { kind: "missing" }> {
  "use cache";
  cacheTag(TAGS.pages, TAGS.page(slug));
  try {
    const db = publicClient();
    const row = one(await db.from("pages").select(PAGE_COLUMNS).eq("slug", slug).eq("status", "published").maybeSingle(), "page");
    if (!row) {
      cacheLife("hours");
      return { kind: "missing" };
    }
    if (!row.is_enabled) {
      cacheLife("hours");
      return { kind: "disabled", page: toPage(row) };
    }
    const sections = many(
      await db.from("page_sections").select("id, type, data, style, is_enabled, sort_order").eq("page_id", row.id).eq("is_enabled", true).order("sort_order"),
      "sections",
    );
    cacheLife("hours");
    return { kind: "ok", page: toPage(row, sections) };
  } catch (err) {
    console.error("getPageBySlug fallback:", err);
    cacheLife("seconds");
    const p = seedPages.find((x) => x.slug === slug && x.status === "published");
    if (!p) return { kind: "missing" };
    if (!p.isEnabled) return { kind: "disabled", page: structuredClone(p) };
    return { kind: "ok", page: structuredClone(p) };
  }
}

export async function getPublicPageSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheTag(TAGS.pages);
  try {
    const rows = many(
      await publicClient().from("pages").select("slug, updated_at").eq("status", "published").eq("is_enabled", true).eq("robots", "index"),
      "page slugs",
    );
    cacheLife("hours");
    return rows.map((r) => ({ slug: r.slug as string, updatedAt: r.updated_at as string }));
  } catch (err) {
    console.error("getPublicPageSlugs fallback:", err);
    cacheLife("seconds");
    return seedPages
      .filter((p) => p.status === "published" && p.isEnabled && p.robots === "index")
      .map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
  }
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
  const { page = 1, perPage = 9, category, tag, q, featuredOnly } = query;
  try {
    const db = publicClient();
    let req = db.from("blogs").select(BLOG_COLUMNS, { count: "exact" }).lte("published_at", new Date().toISOString()).in("status", ["published", "scheduled"]);

    if (category) {
      const c = one(await db.from("blog_categories").select("id").eq("slug", category).maybeSingle(), "category");
      if (!c) {
        cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
        return { items: [] as BlogPost[], total: 0, page, totalPages: 1 };
      }
      req = req.eq("category_id", c.id);
    }
    if (tag) {
      const t = one(await db.from("blog_tags").select("id").eq("slug", tag).maybeSingle(), "tag");
      if (!t) {
        cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
        return { items: [] as BlogPost[], total: 0, page, totalPages: 1 };
      }
      const ids = many(await db.from("blog_post_tags").select("blog_id").eq("tag_id", t.id), "tag posts").map((r) => r.blog_id);
      if (!ids.length) {
        cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
        return { items: [] as BlogPost[], total: 0, page, totalPages: 1 };
      }
      req = req.in("id", ids);
    }
    if (q) req = req.textSearch("search_vector", q, { type: "websearch", config: "english" });
    if (featuredOnly) req = req.eq("is_featured", true);

    const from = (page - 1) * perPage;
    const res = await req.order("published_at", { ascending: false }).range(from, from + perPage - 1);
    const rows = many(res, "posts");
    const tags = await tagMap(rows.map((r) => r.id));
    const total = res.count ?? rows.length;
    cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
    return {
      items: rows.map((r) => toPost(r, tags.get(r.id))),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    };
  } catch (err) {
    console.error("getPosts fallback:", err);
    cacheLife("seconds");
    let items = seedPosts.filter((p) => p.status === "published");
    if (category) {
      const cat = seedCategories.find((c) => c.slug === category);
      items = cat ? items.filter((p) => p.categoryId === cat.id) : [];
    }
    if (tag) {
      const tg = seedTags.find((t) => t.slug === tag);
      items = tg ? items.filter((p) => p.tagIds.includes(tg.id)) : [];
    }
    if (q) {
      const ql = q.toLowerCase();
      items = items.filter((p) => p.title.toLowerCase().includes(ql) || p.excerpt.toLowerCase().includes(ql));
    }
    if (featuredOnly) items = items.filter((p) => p.isFeatured);
    const total = items.length;
    const from = (page - 1) * perPage;
    return { items: items.slice(from, from + perPage), total, page, totalPages: Math.max(1, Math.ceil(total / perPage)) };
  }
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheTag(TAGS.blog);
  try {
    const row = one(
      await publicClient().from("blogs").select(BLOG_COLUMNS).eq("slug", slug).in("status", ["published", "scheduled"]).lte("published_at", new Date().toISOString()).maybeSingle(),
      "post",
    );
    if (!row) {
      cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
      return null;
    }
    const tags = await tagMap([row.id]);
    cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
    return toPost(row, tags.get(row.id));
  } catch (err) {
    console.error("getPostBySlug fallback:", err);
    cacheLife("seconds");
    return seedPosts.find((p) => p.slug === slug && p.status === "published") ?? null;
  }
}

export async function getRelatedPosts(post: BlogPost, limit = 3): Promise<BlogPost[]> {
  "use cache";
  cacheTag(TAGS.blog);
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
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
  try {
    const rows = many(await publicClient().from("blog_categories").select("id, name, slug, description").order("sort_order"), "categories");
    cacheLife("hours");
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description ?? undefined,
    }));
  } catch (err) {
    console.error("getCategories fallback:", err);
    cacheLife("seconds");
    return seedCategories;
  }
}

export async function getTags(): Promise<BlogTag[]> {
  "use cache";
  cacheTag(TAGS.blog);
  try {
    const rows = many(await publicClient().from("blog_tags").select("id, name, slug").order("name"), "tags");
    cacheLife("hours");
    return rows.map((t) => ({ id: t.id, name: t.name, slug: t.slug }));
  } catch (err) {
    console.error("getTags fallback:", err);
    cacheLife("seconds");
    return seedTags;
  }
}

/* ---------- Offers ---------- */
/** Active offers inside their start/end window (enforced by RLS too), highest priority first. */
export async function getActiveOffers(placement?: Offer["placement"]): Promise<Offer[]> {
  "use cache";
  cacheTag(TAGS.offers);
  try {
    const now = new Date().toISOString();
    let req = publicClient().from("offers").select("*").eq("is_active", true).lte("starts_at", now).gt("ends_at", now);
    if (placement) req = req.eq("placement", placement);
    const rows = many(await req.order("priority", { ascending: false }), "offers");
    cacheLife("minutes"); // expiry takes effect within minutes even without a publish event
    return rows.map(toOffer);
  } catch (err) {
    console.error("getActiveOffers fallback:", err);
    cacheLife("seconds");
    return seedOffers.filter((o) => o.isActive && (!placement || o.placement === placement));
  }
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
  try {
    const rows = many(await publicClient().from("seo_tools").select("*").eq("is_enabled", true).order("sort_order"), "tools");
    cacheLife("hours");
    return rows.map(toTool);
  } catch (err) {
    console.error("getTools fallback:", err);
    cacheLife("seconds");
    return seedTools.filter((t) => t.isEnabled);
  }
}

export async function getToolBySlug(slug: string): Promise<SeoTool | null> {
  "use cache";
  cacheTag(TAGS.tools);
  try {
    const row = one(await publicClient().from("seo_tools").select("*").eq("slug", slug).eq("is_enabled", true).maybeSingle(), "tool");
    cacheLife("hours");
    return row ? toTool(row) : null;
  } catch (err) {
    console.error("getToolBySlug fallback:", err);
    cacheLife("seconds");
    return seedTools.find((t) => t.slug === slug && t.isEnabled) ?? null;
  }
}
