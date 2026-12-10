import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/content/repository";
import { toSection } from "@/lib/content/mappers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { whatsappLink } from "@/lib/utils";
import type { PageDoc } from "@/app/admin/pages/actions";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };
export const instant = false;

/** Staff-only preview of a page's unpublished draft, rendered with the real site design. */
export default async function PreviewPage(props: PageProps<"/preview/[id]">) {
  await requirePage("pages.view");
  const { id } = await props.params;
  const db = await serverClient();
  const { data: page } = await db.from("pages").select("*").eq("id", id).maybeSingle();
  if (!page) notFound();
  let doc = page.draft as PageDoc | null;
  if (!doc) {
    const { data: sections } = await db.from("page_sections").select("*").eq("page_id", id).order("sort_order");
    doc = { ...page, sections: (sections ?? []).map((s) => ({ client_id: s.id, type: s.type, is_enabled: s.is_enabled, style: s.style, data: s.data })) } as PageDoc;
  }
  const settings = await getSettings();
  const sections = doc.sections.filter((s) => s.is_enabled).map((s, i) => toSection({ id: s.client_id, type: s.type, data: s.data, style: s.style, is_enabled: true, sort_order: i }));
  const path = `/${doc.slug}`;

  return (
    <>
      <div className="sticky top-0 z-50 bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-amber-950">
        PREVIEW — unpublished draft of “{doc.title}”. Visitors don&apos;t see these changes until you publish.
      </div>
      <Header />
      <main className="flex-1">
        {doc.slug !== "" && (
          <PageBanner eyebrow={doc.banner?.eyebrow} title={doc.banner?.title || doc.title} description={doc.banner?.description} image={doc.banner?.image} crumbs={[{ label: "Home", href: "/" }, { label: doc.title }]} />
        )}
        <SectionRenderer sections={sections} ctx={{ settings, whatsappHref: whatsappLink(settings.whatsapp, { path }), pathname: path }} />
      </main>
      <Footer />
    </>
  );
}
