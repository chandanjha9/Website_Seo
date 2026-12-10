import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, KeyRound } from "lucide-react";
import { getToolBySlug, getTools } from "@/lib/content/repository";
import { PageBanner } from "@/components/layout/PageBanner";
import { ToolCard } from "@/components/tools/ToolCard";
import { KeywordDensityTool } from "@/components/tools/KeywordDensityTool";
import { MetaDescriptionTool, MetaTitleTool } from "@/components/tools/MetaTools";
import { RobotsTool, SchemaTool, SlugTool } from "@/components/tools/GeneratorTools";
import { BrokenLinkTool, MetaTagCheckerTool, PageSpeedTool, SeoScoreTool, SiteAuditTool, SitemapGeneratorTool } from "@/components/tools/ServerTools";

/** Working tools: browser-only generators + server-side analysers (/api/tools/[tool]). */
const READY: Record<string, () => React.JSX.Element> = {
  "keyword-density-checker": KeywordDensityTool,
  "meta-title-generator": MetaTitleTool,
  "meta-description-generator": MetaDescriptionTool,
  "url-slug-generator": SlugTool,
  "robots-txt-generator": RobotsTool,
  "schema-markup-generator": SchemaTool,
  "meta-tag-checker": MetaTagCheckerTool,
  "seo-score-checker": SeoScoreTool,
  "website-seo-audit": SiteAuditTool,
  "broken-link-checker": BrokenLinkTool,
  "sitemap-generator": SitemapGeneratorTool,
  "page-speed-analysis": PageSpeedTool,
};

export async function generateStaticParams() {
  return (await getTools()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) return { title: "Tool not found", robots: { index: false } };
  return {
    title: `Free ${tool.name}`,
    description: tool.description,
    alternates: { canonical: `/tools/${tool.slug}` },
    robots: READY[tool.key] ? undefined : { index: false, follow: true }, // don't index tools that aren't live yet
  };
}

async function ToolPageContent({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) notFound();
  const Tool = READY[tool.key];
  const others = (await getTools()).filter((t) => t.key !== tool.key && t.category === tool.category).slice(0, 3);

  return (
    <>
      <PageBanner eyebrow="Free SEO Tool" title={tool.name} description={tool.description} crumbs={[{ label: "Home", href: "/" }, { label: "SEO Tools", href: "/tools" }, { label: tool.name }]} />
      <div className="container-site py-12">
        {Tool ? (
          <Tool />
        ) : (
          <div className="mx-auto max-w-2xl rounded-[var(--radius-card)] border border-dashed border-primary/40 bg-primary-soft/50 p-10 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-primary shadow-[var(--shadow-card)]">
              {tool.availability === "requires_api" ? <KeyRound className="size-7" aria-hidden="true" /> : <Clock className="size-7" aria-hidden="true" />}
            </span>
            <h2 className="mt-5 text-2xl">This tool is coming soon</h2>
            <p className="mt-3 text-muted">
              {tool.availability === "requires_api"
                ? "This tool needs a live data provider, which hasn't been configured yet."
                : "This tool is being prepared."}{" "}
              Meanwhile, our team can run this analysis for you for free.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/free-consultation" className="rounded-lg bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover">Request free analysis</Link>
              <Link href="/tools" className="rounded-lg border border-primary-dark/30 px-6 py-3 font-semibold text-primary-dark hover:bg-primary-dark hover:text-white">Try other tools</Link>
            </div>
          </div>
        )}
      </div>
      {others.length > 0 && (
        <section className="bg-surface py-12">
          <div className="container-site">
            <h2 className="mb-6 text-2xl">Related tools</h2>
            <div className="grid gap-5 md:grid-cols-3">{others.map((t) => <ToolCard key={t.key} tool={t} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}

/** Request-dependent content sits behind Suspense so on-demand revalidation can rebuild the shell (Cache Components). */
export default function ToolPage(props: PageProps<"/tools/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ToolPageContent {...props} />
    </Suspense>
  );
}
