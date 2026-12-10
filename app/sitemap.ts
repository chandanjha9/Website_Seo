import type { MetadataRoute } from "next";
import { getPosts, getPublicPageSlugs, getSettings, getTools } from "@/lib/content/repository";
import { absoluteUrl } from "@/lib/utils";

/** Generated from content: published + enabled + indexable pages, posts and live tools. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, pages, { items: posts }, tools] = await Promise.all([
    getSettings(),
    getPublicPageSlugs(),
    getPosts({ perPage: 5000 }),
    getTools(),
  ]);
  const u = (p: string) => absoluteUrl(settings.general.siteUrl, p);
  return [
    ...pages.map((p) => ({ url: u(p.slug ? `/${p.slug}` : "/"), lastModified: p.updatedAt, priority: p.slug ? 0.7 : 1 })),
    { url: u("/blog"), priority: 0.6 },
    ...posts.map((p) => ({ url: u(`/blog/${p.slug}`), lastModified: p.publishedAt, priority: 0.6 })),
    { url: u("/tools"), priority: 0.7 },
    ...tools.filter((t) => t.availability !== "requires_api").map((t) => ({ url: u(`/tools/${t.slug}`), priority: 0.6 })),
  ];
}
