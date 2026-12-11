"use server";

import { getStaff } from "@/lib/auth/dal";
import { publicClient } from "@/lib/supabase/public";

export interface LinkTarget {
  url: string;
  title: string;
  kind: "Page" | "Blog" | "Tool";
}

/**
 * Published pages, blog posts and SEO tools, for the "Internal link" picker in the
 * content editors. Read through the anon client, so only live URLs are offered.
 */
export async function listLinkTargets(): Promise<{ ok: true; items: LinkTarget[] } | { ok: false; error: string }> {
  if (!(await getStaff())) return { ok: false, error: "Your session has expired. Please sign in again." };
  const db = publicClient();
  const [pages, posts, tools] = await Promise.all([
    db.from("pages").select("title, slug").eq("status", "published").eq("is_enabled", true).order("title"),
    db.from("blogs").select("title, slug").in("status", ["published", "scheduled"]).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(300),
    db.from("seo_tools").select("name, slug").eq("is_enabled", true).order("sort_order"),
  ]);
  const err = pages.error ?? posts.error ?? tools.error;
  if (err) return { ok: false, error: err.message };
  const items: LinkTarget[] = [
    ...(pages.data ?? []).map((p) => ({ url: p.slug ? `/${p.slug}` : "/", title: p.title, kind: "Page" as const })),
    { url: "/blog", title: "Blog", kind: "Page" },
    { url: "/tools", title: "Free SEO tools", kind: "Page" },
    ...(posts.data ?? []).map((p) => ({ url: `/blog/${p.slug}`, title: p.title, kind: "Blog" as const })),
    ...(tools.data ?? []).map((t) => ({ url: `/tools/${t.slug}`, title: t.name, kind: "Tool" as const })),
  ];
  const seen = new Set<string>();
  return { ok: true, items: items.filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true))) };
}
