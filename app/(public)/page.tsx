import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPageBySlug, getSettings, getSocialLinks } from "@/lib/content/repository";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { faqLd, jsonLd, organizationLd, pageMetadata } from "@/lib/seo";
import { whatsappLink } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [res, settings] = await Promise.all([getPageBySlug(""), getSettings()]);
  return res.kind === "ok" ? pageMetadata(res.page, settings) : {};
}

export default async function HomePage() {
  const [res, settings, social] = await Promise.all([getPageBySlug(""), getSettings(), getSocialLinks()]);
  if (res.kind !== "ok") notFound();
  const faqs = res.page.sections.flatMap((s) => (s.type === "faq" ? s.data.items : []));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationLd(settings, social.map((s) => s.url)))} />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd(faqs))} />}
      <SectionRenderer
        sections={res.page.sections}
        ctx={{ settings, whatsappHref: whatsappLink(settings.whatsapp, { path: "/" }), pathname: "/" }}
      />
    </>
  );
}
