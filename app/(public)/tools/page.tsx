import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { ToolCard } from "@/components/tools/ToolCard";
import { getTools } from "@/lib/content/repository";
import type { SeoTool } from "@/lib/content/types";

export const metadata: Metadata = {
  title: "Free SEO Tools",
  description: "Free SEO tools: keyword density checker, meta title & description generator, robots.txt generator, schema markup generator and more. No sign-up needed.",
  alternates: { canonical: "/tools" },
};

const GROUPS: { key: SeoTool["category"]; label: string }[] = [
  { key: "content", label: "Content & On-Page" },
  { key: "technical", label: "Technical SEO" },
  { key: "keywords", label: "Keywords & Rankings" },
  { key: "links", label: "Links" },
  { key: "performance", label: "Performance" },
  { key: "ai", label: "AI Search" },
];

export default async function ToolsPage() {
  const tools = await getTools();
  return (
    <>
      <PageBanner eyebrow="Free SEO Tools" title="SEO Tools to *Analyse & Improve* Your Website" description="Practical tools for marketers and website owners. Free to use — no account required." crumbs={[{ label: "Home", href: "/" }, { label: "SEO Tools" }]} />
      <div className="container-site space-y-14 py-14">
        {GROUPS.map((g) => {
          const list = tools.filter((t) => t.category === g.key);
          if (!list.length) return null;
          return (
            <section key={g.key} aria-labelledby={`g-${g.key}`}>
              <h2 id={`g-${g.key}`} className="mb-6 text-2xl">{g.label}</h2>
              <div data-stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {list.map((t) => <ToolCard key={t.key} tool={t} />)}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
