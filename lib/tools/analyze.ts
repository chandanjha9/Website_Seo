import "server-only";
import { parse } from "node-html-parser";
import type { FetchResult } from "./safe-fetch";

export interface PageData {
  url: string;
  status: number;
  title: string;
  description: string;
  canonical: string;
  robots: string;
  viewport: string;
  charset: string;
  lang: string;
  h1: string[];
  headings: { level: number; text: string }[];
  wordCount: number;
  images: { src: string; alt: string | null }[];
  links: { href: string; text: string; internal: boolean; nofollow: boolean }[];
  og: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd: { types: string[]; valid: boolean }[];
  favicon: boolean;
  hreflang: { lang: string; href: string }[];
  metaTags: { name: string; content: string }[];
}

const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();

export function parsePage(fr: FetchResult): PageData {
  const root = parse(fr.body, { comment: false, blockTextElements: { script: true, style: true, noscript: false } });
  const base = new URL(fr.url);
  const meta = (sel: string) => clean(root.querySelector(sel)?.getAttribute("content"));
  const abs = (h: string) => {
    try { return new URL(h, base).toString(); } catch { return ""; }
  };

  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  const metaTags: { name: string; content: string }[] = [];
  for (const m of root.querySelectorAll("meta")) {
    const key = m.getAttribute("property") ?? m.getAttribute("name");
    const content = clean(m.getAttribute("content"));
    if (!key) continue;
    metaTags.push({ name: key, content });
    if (key.startsWith("og:")) og[key.slice(3)] = content;
    if (key.startsWith("twitter:")) twitter[key.slice(8)] = content;
  }

  const jsonLd = root.querySelectorAll('script[type="application/ld+json"]').map((s) => {
    try {
      const data = JSON.parse(s.text);
      const items = Array.isArray(data) ? data : data["@graph"] ?? [data];
      return { types: items.map((x: { "@type"?: string | string[] }) => [x["@type"]].flat().join("/")).filter(Boolean), valid: true };
    } catch {
      return { types: [], valid: false };
    }
  });

  const body = root.querySelector("body");
  body?.querySelectorAll("script,style,noscript,svg").forEach((n) => n.remove());
  const text = clean(body?.text ?? "");

  return {
    url: fr.url,
    status: fr.status,
    title: clean(root.querySelector("title")?.text),
    description: meta('meta[name="description"]'),
    canonical: abs(root.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "") ,
    robots: meta('meta[name="robots"]').toLowerCase(),
    viewport: meta('meta[name="viewport"]'),
    charset: clean(root.querySelector("meta[charset]")?.getAttribute("charset")) || (/charset=/i.test(fr.headers["content-type"] ?? "") ? "header" : ""),
    lang: clean(root.querySelector("html")?.getAttribute("lang")),
    h1: root.querySelectorAll("h1").map((h) => clean(h.text)),
    headings: root.querySelectorAll("h1,h2,h3,h4").map((h) => ({ level: Number(h.tagName[1]), text: clean(h.text).slice(0, 120) })),
    wordCount: text ? text.split(" ").length : 0,
    images: root.querySelectorAll("img").map((i) => ({ src: abs(i.getAttribute("src") ?? i.getAttribute("data-src") ?? ""), alt: i.hasAttribute("alt") ? clean(i.getAttribute("alt")) : null })),
    links: root.querySelectorAll("a[href]").flatMap((a) => {
      const raw = a.getAttribute("href") ?? "";
      if (/^(#|mailto:|tel:|javascript:)/i.test(raw)) return [];
      const href = abs(raw);
      if (!href) return [];
      return [{ href: href.split("#")[0], text: clean(a.text).slice(0, 80), internal: new URL(href).hostname === base.hostname, nofollow: /nofollow/i.test(a.getAttribute("rel") ?? "") }];
    }),
    og,
    twitter,
    jsonLd,
    favicon: Boolean(root.querySelector('link[rel~="icon"]')),
    hreflang: root.querySelectorAll('link[rel="alternate"][hreflang]').map((l) => ({ lang: l.getAttribute("hreflang") ?? "", href: l.getAttribute("href") ?? "" })),
    metaTags,
  };
}

export type CheckStatus = "pass" | "warn" | "fail";
export interface Check {
  id: string;
  group: "Meta" | "Content" | "Technical" | "Social" | "Performance";
  label: string;
  status: CheckStatus;
  detail: string;
  weight: number;
}

/** Runs on-page checks and returns a 0–100 score (pass = full weight, warn = half). */
export function scorePage(p: PageData, fr: FetchResult, extras: { robotsTxt: boolean; sitemap: boolean }) {
  const c: Check[] = [];
  const add = (id: string, group: Check["group"], label: string, status: CheckStatus, detail: string, weight = 3) => c.push({ id, group, label, status, detail, weight });
  const tl = p.title.length;
  add("title", "Meta", "Title tag", !tl ? "fail" : tl < 30 || tl > 60 ? "warn" : "pass", tl ? `${tl} characters — “${p.title.slice(0, 70)}”. Aim for 30–60.` : "Missing <title>.", 6);
  const dl = p.description.length;
  add("description", "Meta", "Meta description", !dl ? "fail" : dl < 70 || dl > 160 ? "warn" : "pass", dl ? `${dl} characters. Aim for 70–160.` : "Missing meta description.", 5);
  add("h1", "Content", "Single H1 heading", p.h1.length === 1 ? "pass" : p.h1.length === 0 ? "fail" : "warn", p.h1.length === 1 ? `“${p.h1[0].slice(0, 70)}”` : p.h1.length === 0 ? "No H1 found." : `${p.h1.length} H1 tags found — use one.`, 5);
  add("h2", "Content", "Subheadings (H2)", p.headings.some((h) => h.level === 2) ? "pass" : "warn", `${p.headings.filter((h) => h.level === 2).length} H2 headings.`, 2);
  add("words", "Content", "Content length", p.wordCount >= 300 ? "pass" : p.wordCount >= 150 ? "warn" : "fail", `${p.wordCount} words of visible text.`, 4);
  const noAlt = p.images.filter((i) => !i.alt).length;
  add("alt", "Content", "Image alt text", p.images.length === 0 || noAlt === 0 ? "pass" : noAlt / p.images.length > 0.3 ? "fail" : "warn", p.images.length ? `${p.images.length - noAlt}/${p.images.length} images have alt text.` : "No images found.", 3);
  const internal = p.links.filter((l) => l.internal).length;
  add("internal-links", "Content", "Internal links", internal >= 3 ? "pass" : "warn", `${internal} internal, ${p.links.length - internal} external links.`, 2);
  add("https", "Technical", "HTTPS", fr.url.startsWith("https://") ? "pass" : "fail", fr.url.startsWith("https://") ? "Served over HTTPS." : "Not using HTTPS.", 5);
  add("status", "Technical", "HTTP status", fr.status === 200 ? "pass" : "fail", `Status ${fr.status}${fr.redirects.length ? ` after ${fr.redirects.length} redirect(s)` : ""}.`, 5);
  add("canonical", "Technical", "Canonical tag", p.canonical ? "pass" : "warn", p.canonical ? p.canonical : "No canonical tag.", 3);
  add("indexable", "Technical", "Indexable", /noindex/.test(p.robots) || /noindex/i.test(fr.headers["x-robots-tag"] ?? "") ? "fail" : "pass", /noindex/.test(p.robots) ? "Page is set to noindex." : "No noindex directive.", 5);
  add("viewport", "Technical", "Mobile viewport", p.viewport ? "pass" : "fail", p.viewport || "Missing viewport meta tag.", 4);
  add("lang", "Technical", "Language attribute", p.lang ? "pass" : "warn", p.lang ? `lang="${p.lang}"` : "Missing <html lang>.", 2);
  add("charset", "Technical", "Character encoding", p.charset ? "pass" : "warn", p.charset ? "Declared." : "No charset declared.", 1);
  add("schema", "Technical", "Structured data", p.jsonLd.some((j) => j.valid) ? "pass" : p.jsonLd.length ? "fail" : "warn", p.jsonLd.length ? `${p.jsonLd.map((j) => (j.valid ? j.types.join(", ") || "item" : "invalid JSON")).join("; ")}` : "No JSON-LD found.", 3);
  add("robots-txt", "Technical", "robots.txt", extras.robotsTxt ? "pass" : "warn", extras.robotsTxt ? "Found." : "No robots.txt found.", 2);
  add("sitemap", "Technical", "XML sitemap", extras.sitemap ? "pass" : "warn", extras.sitemap ? "Found." : "No sitemap.xml found (or not listed in robots.txt).", 2);
  add("favicon", "Technical", "Favicon", p.favicon ? "pass" : "warn", p.favicon ? "Declared." : "No favicon link tag.", 1);
  add("og", "Social", "Open Graph tags", p.og.title && p.og.image ? "pass" : p.og.title || p.og.description ? "warn" : "fail", `og:title ${p.og.title ? "✓" : "✗"} · og:description ${p.og.description ? "✓" : "✗"} · og:image ${p.og.image ? "✓" : "✗"}`, 2);
  add("twitter", "Social", "Twitter card", p.twitter.card ? "pass" : "warn", p.twitter.card ? `twitter:card = ${p.twitter.card}` : "No twitter:card tag.", 1);
  add("ttfb", "Performance", "Response time", fr.timeMs < 800 ? "pass" : fr.timeMs < 2000 ? "warn" : "fail", `${fr.timeMs} ms to download the HTML.`, 3);
  add("size", "Performance", "HTML size", fr.bytes < 200_000 ? "pass" : fr.bytes < 600_000 ? "warn" : "fail", `${Math.round(fr.bytes / 1024)} KB.`, 2);
  add("compression", "Performance", "Compression", /gzip|br|zstd/.test(fr.headers["content-encoding"] ?? "") ? "pass" : "warn", fr.headers["content-encoding"] ? `content-encoding: ${fr.headers["content-encoding"]}` : "No gzip/brotli compression detected.", 2);
  const total = c.reduce((a, x) => a + x.weight, 0);
  const got = c.reduce((a, x) => a + (x.status === "pass" ? x.weight : x.status === "warn" ? x.weight / 2 : 0), 0);
  return { score: Math.round((got / total) * 100), checks: c };
}
