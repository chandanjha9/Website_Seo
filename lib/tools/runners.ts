import "server-only";
import { parsePage, scorePage, type PageData } from "./analyze";
import { FetchBlockedError, normalizeInputUrl, pool, safeFetch, type FetchResult } from "./safe-fetch";

const isHtml = (fr: FetchResult) => /text\/html|application\/xhtml/i.test(fr.headers["content-type"] ?? "");

async function fetchPage(url: string | URL) {
  const fr = await safeFetch(url);
  if (!isHtml(fr)) throw new FetchBlockedError(`That URL returned ${fr.headers["content-type"] ?? "non-HTML content"}, not a web page.`);
  return fr;
}

async function siteExtras(origin: string) {
  const [robots, sitemap] = await Promise.all([
    safeFetch(`${origin}/robots.txt`, { maxBytes: 200_000, accept: "text/plain" }).catch(() => null),
    safeFetch(`${origin}/sitemap.xml`, { method: "GET", maxBytes: 50_000, accept: "application/xml,text/xml" }).catch(() => null),
  ]);
  const robotsTxt = robots?.ok && /user-agent|disallow|allow|sitemap/i.test(robots.body) ? robots.body : "";
  const sitemapOk = Boolean((sitemap?.ok && /<(urlset|sitemapindex)/i.test(sitemap.body)) || /^sitemap:/im.test(robotsTxt));
  return { robotsTxt: Boolean(robotsTxt), sitemap: sitemapOk, robotsBody: robotsTxt };
}

/* ---------------- Meta Tag Checker ---------------- */
export async function metaTagChecker(input: string) {
  const fr = await fetchPage(input);
  const p = parsePage(fr);
  const tips: string[] = [];
  if (!p.title) tips.push("Add a <title> tag (30–60 characters) with your main keyword.");
  else if (p.title.length > 60) tips.push("Shorten the title to about 60 characters so it isn't cut off in Google.");
  if (!p.description) tips.push("Add a meta description (70–160 characters) that summarises the page and invites clicks.");
  else if (p.description.length > 160) tips.push("Shorten the meta description to about 160 characters.");
  if (!p.canonical) tips.push("Add a canonical link tag to prevent duplicate-content issues.");
  if (!p.viewport) tips.push('Add <meta name="viewport" content="width=device-width, initial-scale=1"> for mobile.');
  if (!p.og.image) tips.push("Add og:image so the page shows a preview image when shared.");
  if (!p.twitter.card) tips.push('Add <meta name="twitter:card" content="summary_large_image">.');
  if (/noindex/.test(p.robots)) tips.push("This page is noindex — search engines won't show it.");
  return {
    url: fr.url, status: fr.status, redirects: fr.redirects,
    title: p.title, description: p.description, canonical: p.canonical, robots: p.robots || "(not set — defaults to index, follow)",
    viewport: p.viewport, lang: p.lang, charset: p.charset, og: p.og, twitter: p.twitter, hreflang: p.hreflang,
    metaTags: p.metaTags.slice(0, 60), h1: p.h1, tips,
  };
}

/* ---------------- SEO Score Checker ---------------- */
export async function seoScoreChecker(input: string) {
  const fr = await fetchPage(input);
  const p = parsePage(fr);
  const extras = await siteExtras(new URL(fr.url).origin);
  const { score, checks } = scorePage(p, fr, extras);
  return {
    url: fr.url, score, checks,
    summary: { words: p.wordCount, images: p.images.length, links: p.links.length, headings: p.headings.length, timeMs: fr.timeMs, kb: Math.round(fr.bytes / 1024) },
    headings: p.headings.slice(0, 40),
  };
}

/* ---------------- Crawler (same host, BFS) ---------------- */
interface Crawled { url: string; status: number; timeMs: number; page?: PageData; error?: string; depth: number }

async function crawl(start: URL, maxPages: number, budgetMs: number) {
  const deadline = Date.now() + budgetMs;
  const seen = new Set<string>([start.toString()]);
  let frontier: { url: string; depth: number }[] = [{ url: start.toString(), depth: 0 }];
  const results: Crawled[] = [];
  while (frontier.length && results.length < maxPages && Date.now() < deadline) {
    const batch = frontier.slice(0, maxPages - results.length);
    frontier = frontier.slice(batch.length);
    const done = await pool(batch, 5, deadline, async ({ url, depth }) => {
      try {
        const fr = await safeFetch(url);
        if (!isHtml(fr)) return { url: fr.url, status: fr.status, timeMs: fr.timeMs, depth } as Crawled;
        return { url: fr.url, status: fr.status, timeMs: fr.timeMs, page: parsePage(fr), depth } as Crawled;
      } catch (e) {
        return { url, status: 0, timeMs: 0, error: e instanceof Error ? e.message : "fetch failed", depth } as Crawled;
      }
    });
    for (const r of done) {
      if (!r) continue;
      results.push(r);
      for (const l of r.page?.links ?? []) {
        if (!l.internal || l.nofollow) continue;
        const u = l.href.replace(/\/$/, "") || l.href;
        if (/\.(pdf|jpe?g|png|gif|webp|svg|zip|mp4|mp3|docx?|xlsx?)$/i.test(u)) continue;
        const key = new URL(l.href).toString();
        if (!seen.has(key) && seen.size < maxPages * 4) {
          seen.add(key);
          frontier.push({ url: key, depth: r.depth + 1 });
        }
      }
    }
  }
  return { results, timedOut: Date.now() >= deadline };
}

/* ---------------- Website SEO Audit ---------------- */
export async function websiteAudit(input: string) {
  const start = normalizeInputUrl(input);
  const [{ results, timedOut }, extras] = await Promise.all([crawl(start, 15, 35_000), siteExtras(start.origin)]);
  const issues: { severity: "high" | "medium" | "low"; issue: string; urls: string[] }[] = [];
  const pages = results.filter((r) => r.page);
  const push = (severity: "high" | "medium" | "low", issue: string, urls: string[]) => urls.length && issues.push({ severity, issue, urls: urls.slice(0, 10) });
  push("high", "Broken or unreachable pages (4xx/5xx)", results.filter((r) => r.status >= 400 || r.status === 0).map((r) => r.url));
  push("high", "Missing title tag", pages.filter((r) => !r.page!.title).map((r) => r.url));
  push("medium", "Missing meta description", pages.filter((r) => !r.page!.description).map((r) => r.url));
  push("medium", "Missing H1", pages.filter((r) => r.page!.h1.length === 0).map((r) => r.url));
  push("low", "Multiple H1 tags", pages.filter((r) => r.page!.h1.length > 1).map((r) => r.url));
  push("medium", "Thin content (under 200 words)", pages.filter((r) => r.page!.wordCount < 200).map((r) => r.url));
  push("high", "Pages blocked by noindex", pages.filter((r) => /noindex/.test(r.page!.robots)).map((r) => r.url));
  push("low", "Images without alt text", pages.filter((r) => r.page!.images.some((i) => !i.alt)).map((r) => r.url));
  push("low", "Slow pages (HTML over 2 s)", results.filter((r) => r.timeMs > 2000).map((r) => r.url));
  const dup = (key: "title" | "description") => {
    const m = new Map<string, string[]>();
    for (const r of pages) { const v = r.page![key]; if (v) m.set(v, [...(m.get(v) ?? []), r.url]); }
    return [...m.values()].filter((u) => u.length > 1).flat();
  };
  push("medium", "Duplicate titles", dup("title"));
  push("medium", "Duplicate meta descriptions", dup("description"));
  if (!extras.robotsTxt) issues.push({ severity: "low", issue: "No robots.txt file", urls: [`${start.origin}/robots.txt`] });
  if (!extras.sitemap) issues.push({ severity: "medium", issue: "No XML sitemap found", urls: [`${start.origin}/sitemap.xml`] });
  const penalty = issues.reduce((a, i) => a + (i.severity === "high" ? 12 : i.severity === "medium" ? 6 : 2), 0);
  return {
    url: start.toString(),
    score: Math.max(0, 100 - penalty),
    crawled: results.length,
    timedOut,
    issues: issues.sort((a, b) => ["high", "medium", "low"].indexOf(a.severity) - ["high", "medium", "low"].indexOf(b.severity)),
    pages: results.map((r) => ({ url: r.url, status: r.status, title: r.page?.title ?? "", words: r.page?.wordCount ?? 0, timeMs: r.timeMs, error: r.error })),
  };
}

/* ---------------- Broken Link Checker ---------------- */
export async function brokenLinkChecker(input: string) {
  const start = normalizeInputUrl(input);
  const { results } = await crawl(start, 8, 15_000);
  const sources = new Map<string, Set<string>>();
  for (const r of results) for (const l of r.page?.links ?? []) {
    if (!sources.has(l.href)) sources.set(l.href, new Set());
    sources.get(l.href)!.add(r.url);
  }
  const crawledStatus = new Map(results.map((r) => [r.url, r.status]));
  const links = [...sources.keys()].slice(0, 150);
  const deadline = Date.now() + 25_000;
  const checked = await pool(links, 8, deadline, async (href) => {
    if (crawledStatus.has(href)) return { href, status: crawledStatus.get(href)! };
    try {
      let r = await safeFetch(href, { method: "HEAD", maxRedirects: 5 });
      if (r.status === 405 || r.status === 403 || r.status === 501) r = await safeFetch(href, { maxBytes: 20_000 });
      return { href, status: r.status };
    } catch (e) {
      return { href, status: 0, error: e instanceof FetchBlockedError ? "blocked/unresolvable" : e instanceof Error ? e.message.slice(0, 80) : "error" };
    }
  });
  const all = checked.filter(Boolean) as { href: string; status: number; error?: string }[];
  const broken = all.filter((l) => l.status === 0 || l.status >= 400).map((l) => ({ ...l, foundOn: [...(sources.get(l.href) ?? [])].slice(0, 5) }));
  return { url: start.toString(), pagesCrawled: results.length, linksFound: sources.size, linksChecked: all.length, brokenCount: broken.length, broken, notChecked: Math.max(0, sources.size - all.length) };
}

/* ---------------- Sitemap Generator ---------------- */
export async function sitemapGenerator(input: string) {
  const start = normalizeInputUrl(input);
  const { results, timedOut } = await crawl(start, 100, 40_000);
  const urls = results
    .filter((r) => r.page && r.status === 200 && !/noindex/.test(r.page.robots) && (!r.page.canonical || r.page.canonical.replace(/\/$/, "") === r.url.replace(/\/$/, "")))
    .map((r) => ({ loc: r.url, priority: r.depth === 0 ? "1.0" : r.depth === 1 ? "0.8" : "0.6" }));
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${esc(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`).join("\n")}\n</urlset>\n`;
  return { url: start.toString(), crawled: results.length, included: urls.length, excluded: results.length - urls.length, timedOut, xml };
}

/* ---------------- Page Speed (Google PageSpeed Insights API) ---------------- */
export async function pageSpeed(input: string, strategy: "mobile" | "desktop") {
  const target = normalizeInputUrl(input);
  const params = new URLSearchParams({ url: target.toString(), strategy, category: "performance" });
  if (process.env.GOOGLE_PAGESPEED_API_KEY) params.set("key", process.env.GOOGLE_PAGESPEED_API_KEY);
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`, { signal: AbortSignal.timeout(55_000) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message ?? `HTTP ${res.status}`;
    if (res.status === 429) throw new FetchBlockedError("Google PageSpeed quota reached. Add a free GOOGLE_PAGESPEED_API_KEY to raise the limit, or try again later.");
    throw new FetchBlockedError(`PageSpeed Insights couldn't test this URL: ${msg}`);
  }
  const lh = json.lighthouseResult;
  const a = lh?.audits ?? {};
  const metric = (id: string) => ({ value: a[id]?.displayValue ?? "—", score: a[id]?.score ?? null });
  const field = json.loadingExperience?.metrics ?? {};
  const opportunities = Object.values(a as Record<string, { id: string; title: string; score: number | null; details?: { type?: string; overallSavingsMs?: number }; displayValue?: string }>)
    .filter((x) => x.details?.type === "opportunity" && (x.details.overallSavingsMs ?? 0) > 100)
    .sort((x, y) => (y.details!.overallSavingsMs ?? 0) - (x.details!.overallSavingsMs ?? 0))
    .slice(0, 8)
    .map((x) => ({ title: x.title, savingsMs: Math.round(x.details!.overallSavingsMs ?? 0) }));
  return {
    url: lh?.finalDisplayedUrl ?? target.toString(),
    strategy,
    score: lh?.categories?.performance?.score != null ? Math.round(lh.categories.performance.score * 100) : null,
    lab: { FCP: metric("first-contentful-paint"), LCP: metric("largest-contentful-paint"), TBT: metric("total-blocking-time"), CLS: metric("cumulative-layout-shift"), SI: metric("speed-index") },
    field: {
      LCP: field.LARGEST_CONTENTFUL_PAINT_MS?.category ?? null,
      INP: field.INTERACTION_TO_NEXT_PAINT?.category ?? null,
      CLS: field.CUMULATIVE_LAYOUT_SHIFT_SCORE?.category ?? null,
    },
    opportunities,
  };
}
