import type { Offer, SeoTool } from "../types";

export const seedOffers: Offer[] = [
  {
    id: "o1",
    title: "Year-End Offer: Free AI Visibility Audit",
    description: "Sign up for any SEO plan before 31 January and get a complete AI search visibility audit free.",
    banner: null,
    cta: { label: "Claim Offer", url: "/free-consultation", variant: "secondary" },
    startsAt: "2026-12-01T00:00:00.000Z",
    endsAt: "2027-01-31T23:59:59.000Z",
    isActive: true,
    placement: "homepage_section",
    priority: 10,
  },
  {
    id: "o2",
    title: "20% off PPC setup",
    description: "Launch your first Google Ads campaign with 20% off the setup fee.",
    banner: null,
    cta: { label: "View PPC Packages", url: "/packages/ppc-packages", variant: "secondary" },
    startsAt: "2026-12-01T00:00:00.000Z",
    endsAt: "2026-12-31T23:59:59.000Z",
    isActive: true,
    placement: "top_bar",
    priority: 5,
  },
];

const t = (
  sortOrder: number,
  key: string,
  name: string,
  icon: string,
  category: SeoTool["category"],
  availability: SeoTool["availability"],
  shortDescription: string,
  description: string,
  provider?: string,
): SeoTool => ({
  key,
  slug: key,
  name,
  icon,
  category,
  availability,
  shortDescription,
  description,
  provider,
  isEnabled: true,
  sortOrder,
});

/** availability: ready = works now in the browser; server = in-house server handler (Phase 6);
 * requires_api = needs a paid/external provider key configured by the admin. */
export const seedTools: SeoTool[] = [
  t(1, "keyword-density-checker", "Keyword Density Checker", "percent", "content", "ready", "Find the most used words and phrases in any text.", "Paste your content to see word count, top keywords, two- and three-word phrases and their density."),
  t(2, "meta-title-generator", "Meta Title Generator", "heading", "content", "ready", "Create click-worthy SEO titles with a live SERP preview.", "Generate title variations from your keyword and brand, with pixel-width guidance and a Google preview."),
  t(3, "meta-description-generator", "Meta Description Generator", "align-left", "content", "ready", "Write meta descriptions that fit and convert.", "Build meta descriptions from your keyword, benefit and call-to-action with live length checks."),
  t(4, "url-slug-generator", "URL Slug Generator", "link-2", "content", "ready", "Turn any title into a clean, SEO-friendly URL slug.", "Convert titles into lowercase, hyphenated slugs with optional stop-word removal and transliteration."),
  t(5, "robots-txt-generator", "Robots.txt Generator", "bot", "technical", "ready", "Build a valid robots.txt file in seconds.", "Choose crawlers, allow/disallow rules, crawl delay and sitemap location, then copy or download the file."),
  t(6, "schema-markup-generator", "Schema Markup Generator", "braces", "technical", "ready", "Generate JSON-LD for Organization, FAQ, Article and more.", "Fill in a form and get valid JSON-LD structured data ready to paste into your page."),
  t(7, "meta-tag-checker", "Meta Tag Checker", "tags", "technical", "server", "Inspect the meta tags of any live URL.", "Fetches a page and reports title, description, canonical, robots, Open Graph and Twitter tags with recommendations."),
  t(8, "seo-score-checker", "SEO Score Checker", "gauge", "technical", "server", "Get an on-page SEO score for any URL.", "Runs 30+ on-page checks on a URL and returns a score with prioritised fixes."),
  t(9, "website-seo-audit", "Website SEO Audit", "clipboard-check", "technical", "server", "Crawl a website and find SEO issues.", "Crawls up to a set number of pages and reports broken pages, duplicate titles, missing meta, thin content and more."),
  t(10, "broken-link-checker", "Broken Link Checker", "unlink", "links", "server", "Find broken internal and external links.", "Crawls your site and lists every link returning 4xx/5xx errors with the page it appears on."),
  t(11, "sitemap-generator", "Sitemap Generator", "network", "technical", "server", "Crawl your site and generate an XML sitemap.", "Discovers indexable pages on your site and builds a downloadable XML sitemap."),
  t(12, "page-speed-analysis", "Page Speed Analysis", "zap", "performance", "server", "Core Web Vitals and performance score for any URL.", "Uses Google PageSpeed Insights to report LCP, INP, CLS and performance opportunities for mobile and desktop.", "Google PageSpeed Insights API (free; optional key raises quota)"),
  t(13, "keyword-research", "Keyword Research", "search", "keywords", "requires_api", "Search volume, difficulty and keyword ideas.", "Find keyword ideas with monthly search volume, difficulty and CPC for any country.", "Keyword data provider (e.g. DataForSEO) — paid"),
  t(14, "backlink-checker", "Backlink Checker", "link", "links", "requires_api", "See who links to any website.", "Lists referring domains and backlinks with anchor text and link type.", "Backlink data provider (e.g. DataForSEO) — paid"),
  t(15, "competitor-analysis", "Competitor Analysis", "swords", "keywords", "requires_api", "Compare your site against competitors.", "Compare organic keywords, traffic estimates and on-page signals between your site and competitors.", "SEO data provider (e.g. DataForSEO) — paid"),
  t(16, "rank-tracking", "Rank Tracking", "trending-up", "keywords", "requires_api", "Track keyword positions on Google.", "Check where your pages rank on Google for target keywords by country and device.", "SERP API (e.g. DataForSEO / SerpApi) — paid"),
  t(17, "ai-seo-assistant", "AI SEO Assistant", "sparkles", "ai", "requires_api", "Ask an AI expert any SEO question.", "Get AI-powered SEO advice, content outlines and optimisation suggestions.", "LLM API (e.g. Claude) — paid"),
  t(18, "ai-visibility-checker", "AI Visibility Checker", "radar", "ai", "requires_api", "Check if AI assistants mention your brand.", "Runs a set of prompts across AI assistants and reports whether your brand is mentioned or cited.", "LLM APIs for each assistant — paid"),
];
