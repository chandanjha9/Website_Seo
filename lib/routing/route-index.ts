/**
 * Fast route index used by proxy.ts BEFORE rendering, so unknown URLs get a real HTTP 404
 * (streamed pages can't change status), disabled pages get their configured behaviour, and
 * admin-managed redirects run server-side.
 *
 * Loads only slugs + redirect rules (never full content) from Supabase with the anon key,
 * cached in memory for TTL_MS. `use cache` doesn't apply inside Proxy, hence the manual cache.
 */
import { createClient } from "@supabase/supabase-js";
import { normalizePath } from "./redirects";

export type RouteDecision =
  | { kind: "pass" }
  | { kind: "redirect"; destination: string; status: 301 | 302 | 307; source?: string }
  | { kind: "not_found" };

interface Index {
  redirects: Map<string, { destination: string; status: 301 | 302 }>;
  pages: Map<string, { enabled: boolean; behavior: string; redirectUrl: string | null }>;
  posts: Map<string, number>; // slug → publish time
  categories: Set<string>;
  tags: Set<string>;
  tools: Set<string>;
  maintenance: boolean;
}

/** Maintenance flag from the cached index (false if the index is unavailable). */
export async function isMaintenanceOn() {
  return (await getIndex())?.maintenance ?? false;
}

const TTL_MS = 10_000;
let cache: { at: number; index: Index } | null = null;
let inflight: Promise<Index> | null = null;

async function load(): Promise<Index> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const [r, p, b, c, t, tl, m] = await Promise.all([
    db.from("redirects").select("source_path, destination, status_code").eq("is_enabled", true),
    db.from("pages").select("slug, is_enabled, disabled_behavior, disabled_redirect_url").eq("status", "published"),
    db.from("blogs").select("slug, published_at").in("status", ["published", "scheduled"]),
    db.from("blog_categories").select("slug"),
    db.from("blog_tags").select("slug"),
    db.from("seo_tools").select("slug").eq("is_enabled", true),
    db.from("website_settings").select("value").eq("key", "maintenance").maybeSingle(),
  ]);
  const err = [r, p, b, c, t, tl, m].find((x) => x.error)?.error;
  if (err) throw new Error(`Route index load failed: ${err.message}`);
  return {
    redirects: new Map(r.data!.map((x) => [x.source_path, { destination: x.destination, status: x.status_code }])),
    pages: new Map(p.data!.map((x) => [x.slug, { enabled: x.is_enabled, behavior: x.disabled_behavior, redirectUrl: x.disabled_redirect_url }])),
    posts: new Map(b.data!.map((x) => [x.slug, Date.parse(x.published_at)])),
    categories: new Set(c.data!.map((x) => x.slug)),
    tags: new Set(t.data!.map((x) => x.slug)),
    tools: new Set(tl.data!.map((x) => x.slug)),
    maintenance: Boolean((m.data?.value as { enabled?: boolean } | undefined)?.enabled),
  };
}

async function getIndex(): Promise<Index | null> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.index;
  inflight ??= load().finally(() => (inflight = null));
  try {
    const index = await inflight;
    cache = { at: Date.now(), index };
    return index;
  } catch (e) {
    console.error(e);
    return cache?.index ?? null; // serve stale index, or fail open (pages still call notFound())
  }
}

const STATIC_PREFIXES = ["/_next", "/api", "/admin", "/control-panel-access", "/staff-access", "/page-not-found", "/maintenance", "/preview"];
const STATIC_PATHS = new Set(["/", "/blog", "/tools", "/sitemap.xml", "/blog_sitemap.xml", "/robots.txt", "/favicon.ico"]);
const STATIC_EXT_RE = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|map|woff2?|ttf|eot|mp4|webm|pdf|webmanifest)$/i;
const GOOGLE_VERIFY_RE = /^\/google[a-z0-9]+\.html$/i;

/** Paths served directly by Next.js metadata/static handlers without CMS page lookup. */
export function isStaticRoutePath(path: string): boolean {
  return (
    STATIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`)) ||
    STATIC_EXT_RE.test(path) ||
    GOOGLE_VERIFY_RE.test(path)
  );
}

export async function decideRoute(rawPath: string, now = Date.now()): Promise<RouteDecision> {
  const path = normalizePath(rawPath);
  if (isStaticRoutePath(path)) return { kind: "pass" };

  const idx = await getIndex();
  if (!idx) return { kind: "pass" };

  const rule = idx.redirects.get(path);
  if (rule) return { kind: "redirect", destination: rule.destination, status: rule.status, source: path };
  if (STATIC_PATHS.has(path)) return { kind: "pass" };

  const parts = path.slice(1).split("/");
  if (parts[0] === "blog") {
    if (parts.length === 2) {
      const at = idx.posts.get(parts[1]);
      return at !== undefined && at <= now ? { kind: "pass" } : { kind: "not_found" };
    }
    if (parts.length === 3 && parts[1] === "category") return idx.categories.has(parts[2]) ? { kind: "pass" } : { kind: "not_found" };
    if (parts.length === 3 && parts[1] === "tag") return idx.tags.has(parts[2]) ? { kind: "pass" } : { kind: "not_found" };
    return { kind: "not_found" };
  }
  if (parts[0] === "tools") return parts.length === 2 && idx.tools.has(parts[1]) ? { kind: "pass" } : { kind: "not_found" };

  const page = idx.pages.get(parts.join("/"));
  if (!page) return { kind: "not_found" };
  if (!page.enabled) {
    return page.behavior === "redirect" && page.redirectUrl
      ? { kind: "redirect", destination: page.redirectUrl, status: 307 }
      : { kind: "not_found" };
  }
  return { kind: "pass" };
}
