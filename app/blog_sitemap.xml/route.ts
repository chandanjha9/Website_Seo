import { getPosts, getSettings } from "@/lib/content/repository";
import { seedPosts } from "@/lib/content/seed/blog";
import { absoluteUrl, escapeHtml } from "@/lib/utils";

/** Dedicated XML sitemap for /blog and published blog posts. */
export async function GET() {
  let siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bestseoserviceprovider.com";
  let posts: { slug: string; publishedAt: string }[] = seedPosts;

  try {
    const [settings, { items }] = await Promise.all([getSettings(), getPosts({ perPage: 5000 })]);
    siteUrl = settings.general.siteUrl || siteUrl;
    posts = items;
  } catch (err) {
    console.error("blog_sitemap.xml fallback:", err);
  }

  const u = (p: string) => escapeHtml(absoluteUrl(siteUrl, p));
  const entries = [
    `  <url>\n    <loc>${u("/blog")}</loc>\n    <priority>0.6</priority>\n  </url>`,
    ...posts.map(
      (p) =>
        `  <url>\n    <loc>${u(`/blog/${p.slug}`)}</loc>\n    <lastmod>${escapeHtml(p.publishedAt)}</lastmod>\n    <priority>0.6</priority>\n  </url>`,
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=3600",
    },
  });
}
