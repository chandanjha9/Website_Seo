import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/content/repository";
import { absoluteUrl } from "@/lib/utils";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const s = await getSettings();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Admin and the hidden login routes are never crawled (they are also noindex).
      disallow: ["/admin", "/preview", "/control-panel-access", "/staff-access", "/api/"],
    },
    sitemap: absoluteUrl(s.general.siteUrl, "/sitemap.xml"),
  };
}
