import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/content/repository";
import { absoluteUrl } from "@/lib/utils";

export default async function robots(): Promise<MetadataRoute.Robots> {
  let siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bestseoserviceprovider.com";
  try {
    const s = await getSettings();
    siteUrl = s.general.siteUrl || siteUrl;
  } catch (err) {
    console.error("robots.txt fallback:", err);
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Admin and the hidden login routes are never crawled (they are also noindex).
      disallow: ["/admin", "/preview", "/control-panel-access", "/staff-access", "/api/"],
    },
    sitemap: absoluteUrl(siteUrl, "/sitemap.xml"),
  };
}
