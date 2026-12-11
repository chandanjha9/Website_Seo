/** DB row → domain type mappers (snake_case columns → camelCase types in ./types). */
import type { BlogPost, NavigationMenu, Offer, Page, PageSection, SeoTool, SocialLink, WebsiteSettings } from "./types";
import { seedSettings } from "./seed/settings";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export const PAGE_COLUMNS =
  "id, title, slug, template, status, is_enabled, disabled_behavior, disabled_redirect_url, banner, meta_title, meta_description, canonical_url, og_image, robots, sort_order, published_at, updated_at";

export const BLOG_COLUMNS =
  "id, title, slug, excerpt, content_html, featured_image, author_name, author_role, category_id, status, published_at, is_featured, seo_title, meta_description, canonical_url, related_ids, reading_minutes";

const SETTINGS_KEY_MAP: Record<string, keyof WebsiteSettings> = {
  general: "general",
  branding: "branding",
  contact: "contact",
  whatsapp: "whatsapp",
  top_bar: "topBar",
  header_ctas: "headerCtas",
  footer: "footer",
  seo_defaults: "seoDefaults",
  analytics: "analytics",
  maintenance: "maintenance",
  popup: "popup",
};
export const SETTINGS_KEYS = Object.keys(SETTINGS_KEY_MAP);
export const settingsKeyFor = (field: keyof WebsiteSettings) =>
  Object.entries(SETTINGS_KEY_MAP).find(([, v]) => v === field)![0];

/** Merges DB rows over safe defaults so a missing key never breaks the site. */
export function toSettings(rows: Row[]): WebsiteSettings {
  const s: any = structuredClone(seedSettings);
  for (const r of rows) {
    const field = SETTINGS_KEY_MAP[r.key];
    if (!field) continue;
    s[field] = Array.isArray(r.value) ? r.value : { ...(s[field] ?? {}), ...(r.value ?? {}) };
  }
  if (process.env.NEXT_PUBLIC_SITE_URL) s.general.siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  return s;
}

export const toMenu = (r: Row): NavigationMenu => ({ location: r.location, items: r.items ?? [], isEnabled: r.is_enabled });

export const toSocial = (r: Row): SocialLink => ({
  id: r.id,
  platform: r.platform,
  label: r.label,
  url: r.url,
  showIn: r.show_in ?? [],
  isEnabled: r.is_enabled,
  sortOrder: r.sort_order,
});

export const toSection = (r: Row): PageSection =>
  ({
    id: r.id ?? r.client_id,
    type: r.type,
    isEnabled: r.is_enabled ?? true,
    sortOrder: r.sort_order ?? 0,
    style: r.style ?? {},
    data: r.data ?? {},
  }) as PageSection;

export function toPage(r: Row, sections: Row[] = []): Page {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    template: r.template,
    status: r.status,
    isEnabled: r.is_enabled,
    disabledBehavior: r.disabled_behavior,
    disabledRedirectUrl: r.disabled_redirect_url ?? undefined,
    banner: r.banner ?? undefined,
    metaTitle: r.meta_title ?? undefined,
    metaDescription: r.meta_description ?? undefined,
    canonicalUrl: r.canonical_url ?? undefined,
    ogImage: r.og_image ?? null,
    robots: r.robots,
    sortOrder: r.sort_order,
    updatedAt: r.updated_at,
    sections: sections.map(toSection).sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

export function toPost(r: Row, tagIds: string[] = []): BlogPost {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt ?? "",
    contentHtml: r.content_html ?? "",
    featuredImage: r.featured_image ?? null,
    author: { name: r.author_name || "Editorial Team", role: r.author_role ?? undefined },
    categoryId: r.category_id ?? "",
    tagIds,
    status: r.status,
    publishedAt: r.published_at,
    isFeatured: r.is_featured,
    seoTitle: r.seo_title ?? undefined,
    metaDescription: r.meta_description ?? undefined,
    canonicalUrl: r.canonical_url ?? undefined,
    relatedIds: r.related_ids ?? [],
    readingMinutes: r.reading_minutes ?? 1,
  };
}

export const toOffer = (r: Row): Offer => ({
  id: r.id,
  title: r.title,
  description: r.description,
  banner: r.banner ?? null,
  cta: r.cta ?? null,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  isActive: r.is_active,
  placement: r.placement,
  priority: r.priority,
});

export const toTool = (r: Row): SeoTool => ({
  key: r.key,
  slug: r.slug,
  name: r.name,
  shortDescription: r.short_description,
  description: r.description,
  icon: r.icon,
  category: r.category,
  availability: r.availability,
  provider: r.provider ?? undefined,
  isEnabled: r.is_enabled,
  sortOrder: r.sort_order,
});
