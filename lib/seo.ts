import type { Metadata } from "next";
import type { Page, WebsiteSettings } from "./content/types";
import { absoluteUrl } from "./utils";
import { plain } from "@/components/ui/Accent";
import { stripLinks } from "@/components/ui/LinkedText";

export function pageMetadata(page: Page, settings: WebsiteSettings): Metadata {
  const path = page.slug ? `/${page.slug}` : "/";
  const title = plain(page.metaTitle || page.title);
  const description = page.metaDescription || settings.seoDefaults.defaultDescription;
  const og = page.ogImage || settings.seoDefaults.ogImage;
  return {
    title: page.slug ? title : { absolute: title },
    description,
    alternates: { canonical: page.canonicalUrl || path },
    robots: page.robots === "noindex" ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      title,
      description,
      url: absoluteUrl(settings.general.siteUrl, path),
      siteName: settings.general.siteName,
      images: og ? [{ url: og }] : undefined,
    },
    twitter: { card: og ? "summary_large_image" : "summary", title, description },
  };
}

/** JSON-LD helpers. Output is serialised with < escaped to prevent script injection. */
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export function organizationLd(settings: WebsiteSettings, sameAs: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.general.siteName,
    url: settings.general.siteUrl,
    email: settings.contact.email,
    telephone: settings.contact.phone,
    address: settings.contact.address,
    logo: settings.general.logo?.url,
    sameAs,
  };
}

export function breadcrumbLd(siteUrl: string, crumbs: { label: string; href?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: c.href ? absoluteUrl(siteUrl, c.href) : undefined,
    })),
  };
}

export function faqLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: stripLinks(f.answer) },
    })),
  };
}
