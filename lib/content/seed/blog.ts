import type { BlogCategory, BlogPost, BlogTag } from "../types";

export const seedCategories: BlogCategory[] = [
  { id: "c1", name: "SEO", slug: "seo", description: "Search engine optimisation guides and strategy." },
  { id: "c2", name: "AI Search", slug: "ai-search", description: "Getting visible in AI assistants and AI Overviews." },
  { id: "c3", name: "PPC", slug: "ppc", description: "Paid search and social advertising." },
  { id: "c4", name: "Local SEO", slug: "local-seo", description: "Map pack and Google Business Profile growth." },
];

export const seedTags: BlogTag[] = [
  { id: "t1", name: "Technical SEO", slug: "technical-seo" },
  { id: "t2", name: "Content", slug: "content" },
  { id: "t3", name: "GEO", slug: "geo" },
  { id: "t4", name: "Google Ads", slug: "google-ads" },
  { id: "t5", name: "Google Business Profile", slug: "google-business-profile" },
  { id: "t6", name: "Beginners", slug: "beginners" },
];

const author = { name: "RankVista Editorial Team", role: "SEO Specialists" };

export const seedPosts: BlogPost[] = [
  {
    id: "b1",
    title: "How to Get Your Brand Mentioned in AI Answers",
    slug: "how-to-get-your-brand-mentioned-in-ai-answers",
    excerpt: "AI assistants are the new front page. Here's a practical framework to make ChatGPT, Gemini and Perplexity recommend your business.",
    contentHtml: `<p>AI assistants now answer millions of buying questions every day. If your brand isn't part of those answers, you're invisible to a growing share of customers.</p>
<h2>1. Make your entity unambiguous</h2><p>Use consistent business names, descriptions and contact details across your website, Google Business Profile and major directories. Add Organization schema with <code>sameAs</code> links to your official profiles.</p>
<h2>2. Publish answer-ready content</h2><p>Structure pages around the real questions buyers ask. Lead with a direct, two-to-three sentence answer, then expand with evidence, examples and data.</p>
<h2>3. Earn third-party mentions</h2><p>AI models lean heavily on sources they trust: industry publications, reviews and comparison articles. Digital PR and genuine reviews matter more than ever.</p>
<h2>4. Measure your AI visibility</h2><p>Track a fixed set of prompts monthly and record whether your brand is mentioned, cited or recommended — then iterate.</p>`,
    featuredImage: null,
    author,
    categoryId: "c2",
    tagIds: ["t3", "t2"],
    status: "published",
    publishedAt: "2026-11-28T09:00:00.000Z",
    isFeatured: true,
    metaDescription: "A practical framework to get your brand mentioned and cited by ChatGPT, Gemini, Perplexity and Google AI Overviews.",
    readingMinutes: 6,
  },
  {
    id: "b2",
    title: "Technical SEO Checklist: 15 Fixes That Move Rankings",
    slug: "technical-seo-checklist",
    excerpt: "From crawl budget to Core Web Vitals, these are the technical issues we fix first on almost every audit.",
    contentHtml: `<p>Great content can't rank if search engines can't crawl, render and index it. Start with these high-impact technical fixes.</p>
<h2>Crawling & indexing</h2><ul><li>Submit a clean XML sitemap with only canonical, indexable URLs.</li><li>Check robots.txt isn't blocking important sections.</li><li>Fix redirect chains and internal links to redirected URLs.</li></ul>
<h2>Performance</h2><ul><li>Serve modern image formats (WebP/AVIF) with correct dimensions.</li><li>Reduce render-blocking JavaScript.</li><li>Aim for good Core Web Vitals on mobile.</li></ul>
<h2>On-page signals</h2><ul><li>Unique title and meta description on every page.</li><li>One clear H1 per page.</li><li>Structured data that matches visible content.</li></ul>`,
    featuredImage: null,
    author,
    categoryId: "c1",
    tagIds: ["t1", "t6"],
    status: "published",
    publishedAt: "2026-11-15T09:00:00.000Z",
    isFeatured: false,
    metaDescription: "A 15-point technical SEO checklist covering crawling, indexing, Core Web Vitals and on-page signals.",
    readingMinutes: 8,
  },
  {
    id: "b3",
    title: "Google Business Profile Optimisation Guide for Local Businesses",
    slug: "google-business-profile-optimisation-guide",
    excerpt: "Your Google Business Profile is often the first impression customers get. Here's how to make it win the map pack.",
    contentHtml: `<p>For local businesses, the map pack drives more calls and visits than any other search feature.</p>
<h2>Complete every field</h2><p>Primary and secondary categories, services, hours, attributes and a keyword-natural description all help Google understand when to show you.</p>
<h2>Collect reviews consistently</h2><p>Ask every happy customer, respond to every review, and never buy or gate reviews.</p>
<h2>Post and add photos weekly</h2><p>Fresh photos and updates signal an active business and improve engagement.</p>`,
    featuredImage: null,
    author,
    categoryId: "c4",
    tagIds: ["t5", "t6"],
    status: "published",
    publishedAt: "2026-10-30T09:00:00.000Z",
    isFeatured: false,
    metaDescription: "Step-by-step Google Business Profile optimisation guide to rank in the local map pack and get more calls.",
    readingMinutes: 5,
  },
  {
    id: "b4",
    title: "Google Ads Budgeting: How Much Should a Small Business Spend?",
    slug: "google-ads-budgeting-small-business",
    excerpt: "A simple, math-first approach to setting a Google Ads budget that pays for itself.",
    contentHtml: `<p>The right budget starts from your numbers, not a guess.</p><h2>Work backwards from cost per lead</h2><p>Estimate your average cost per click and conversion rate, then calculate how many leads you need per month.</p><h2>Start focused</h2><p>Concentrate budget on your highest-intent keywords before expanding.</p>`,
    featuredImage: null,
    author,
    categoryId: "c3",
    tagIds: ["t4", "t6"],
    status: "published",
    publishedAt: "2026-10-12T09:00:00.000Z",
    isFeatured: false,
    metaDescription: "Learn how to set a profitable Google Ads budget for a small business using cost-per-lead math.",
    readingMinutes: 4,
  },
];
