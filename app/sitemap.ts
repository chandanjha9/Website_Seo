import type { MetadataRoute } from "next";
import { getPosts, getPublicPageSlugs, getSettings, getTools } from "@/lib/content/repository";
import { seedPosts } from "@/lib/content/seed/blog";
import { seedTools } from "@/lib/content/seed/marketing";
import { seedPages } from "@/lib/content/seed/pages";
import { READY_TOOL_KEYS } from "@/lib/tools/ready";
import { absoluteUrl } from "@/lib/utils";

/** Generated from content: published + enabled + indexable pages, posts and live tools. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bestseoserviceprovider.com";
  let pages: { slug: string; updatedAt?: string }[] = seedPages
    .filter((p) => p.status === "published" && p.isEnabled && p.robots === "index")
    .map((p) => ({ slug: p.slug }));
  let posts: { slug: string; publishedAt: string }[] = seedPosts;
  let tools: { key: string; slug: string; availability: string }[] = seedTools;

  try {
    const [settings, dbPages, { items: dbPosts }, dbTools] = await Promise.all([
      getSettings(),
      getPublicPageSlugs(),
      getPosts({ perPage: 5000 }),
      getTools(),
    ]);
    siteUrl = settings.general.siteUrl || siteUrl;
    pages = dbPages;
    posts = dbPosts;
    tools = dbTools;
  } catch (err) {
    console.error("sitemap.xml fallback:", err);
  }

  const u = (p: string) => absoluteUrl(siteUrl, p);
  return [
    ...pages.map((p) => ({
      url: u(p.slug ? `/${p.slug}` : "/"),
      ...(p.updatedAt ? { lastModified: p.updatedAt } : {}),
      priority: p.slug ? 0.7 : 1,
    })),
    { url: u("/blog"), priority: 0.6 },
    ...posts.map((p) => ({ url: u(`/blog/${p.slug}`), lastModified: p.publishedAt, priority: 0.6 })),
    { url: u("/tools"), priority: 0.7 },
    ...tools
      .filter((t) => READY_TOOL_KEYS.has(t.key) && t.availability !== "requires_api")
      .map((t) => ({ url: u(`/tools/${t.slug}`), priority: 0.6 })),
  ];
}
