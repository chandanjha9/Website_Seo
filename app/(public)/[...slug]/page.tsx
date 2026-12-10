import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPageBySlug, getPublicPageSlugs, getSettings } from "@/lib/content/repository";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageBanner, type Crumb } from "@/components/layout/PageBanner";
import { breadcrumbLd, faqLd, jsonLd, pageMetadata } from "@/lib/seo";
import { plain } from "@/components/ui/Accent";
import { whatsappLink } from "@/lib/utils";

/** All CMS pages: services, packages, about, legal, contact … resolved from `pages.slug`. */
export async function generateStaticParams() {
  const slugs = await getPublicPageSlugs();
  return slugs.filter((s) => s.slug !== "").map((s) => ({ slug: s.slug.split("/") }));
}

export async function generateMetadata({ params }: PageProps<"/[...slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [res, settings] = await Promise.all([getPageBySlug(slug.join("/")), getSettings()]);
  return res.kind === "ok" ? pageMetadata(res.page, settings) : { title: "Page not found", robots: { index: false } };
}

async function CmsPageContent({ params }: PageProps<"/[...slug]">) {
  const { slug: parts } = await params;
  const slug = parts.map(decodeURIComponent).join("/");
  const [res, settings] = await Promise.all([getPageBySlug(slug), getSettings()]);

  if (res.kind === "missing") notFound();
  if (res.kind === "disabled") {
    // Disabled page: configured 404 or redirect — normal content is never shown.
    if (res.page.disabledBehavior === "redirect" && res.page.disabledRedirectUrl) redirect(res.page.disabledRedirectUrl);
    notFound();
  }

  const page = res.page;
  const path = `/${slug}`;
  const crumbs: Crumb[] = [{ label: "Home", href: "/" }];
  if (parts.length > 1) {
    const parentLabel = { services: "Services", packages: "Packages", industries: "Industries" }[parts[0]];
    if (parentLabel) crumbs.push({ label: parentLabel });
  }
  crumbs.push({ label: plain(page.title) });
  const faqs = page.sections.flatMap((s) => (s.type === "faq" ? s.data.items : []));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(settings.general.siteUrl, crumbs))} />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd(faqs))} />}
      <PageBanner
        eyebrow={page.banner?.eyebrow}
        title={page.banner?.title ?? page.title}
        description={page.banner?.description}
        image={page.banner?.image}
        crumbs={crumbs}
      />
      <SectionRenderer
        sections={page.sections}
        ctx={{ settings, whatsappHref: whatsappLink(settings.whatsapp, { path }), pathname: path }}
      />
    </>
  );
}

/** Request-dependent content sits behind Suspense so on-demand revalidation can rebuild the shell (Cache Components). */
export default function CmsPage(props: PageProps<"/[...slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CmsPageContent {...props} />
    </Suspense>
  );
}
