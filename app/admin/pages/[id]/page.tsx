import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { denormalizeSectionData } from "@/lib/admin/section-schemas";
import type { SectionType } from "@/lib/content/types";
import { PageEditor } from "./PageEditor";
import type { PageDoc } from "../actions";

export const metadata = { title: "Edit page" };

export default async function EditPage(props: PageProps<"/admin/pages/[id]">) {
  const staff = await requirePage("pages.view");
  const { id } = await props.params;
  const db = await serverClient();
  const { data: page } = await db.from("pages").select("*").eq("id", id).maybeSingle();
  if (!page) notFound();
  const { data: sections } = await db.from("page_sections").select("id, type, data, style, is_enabled, sort_order").eq("page_id", id).order("sort_order");
  const { data: revisions } = await db.from("content_revisions").select("id, note, created_at").eq("entity_type", "page").eq("entity_id", id).order("created_at", { ascending: false }).limit(10);

  // Working copy = saved draft, or the live version if there are no unpublished changes.
  const live: PageDoc = {
    title: page.title, slug: page.slug, template: page.template, is_enabled: page.is_enabled,
    disabled_behavior: page.disabled_behavior, disabled_redirect_url: page.disabled_redirect_url ?? "",
    banner: page.banner ?? { title: page.title }, meta_title: page.meta_title ?? "", meta_description: page.meta_description ?? "",
    canonical_url: page.canonical_url ?? "", og_image: page.og_image ?? "", robots: page.robots,
    sections: (sections ?? []).map((s) => ({ client_id: s.id, type: s.type, is_enabled: s.is_enabled, style: s.style ?? {}, data: s.data ?? {} })),
  };
  const doc: PageDoc = (page.draft as PageDoc | null) ?? live;
  doc.sections = doc.sections.map((s) => ({ ...s, data: denormalizeSectionData(s.type as SectionType, s.data) }));

  return (
    <PageEditor
      id={page.id}
      initial={doc}
      hasDraft={Boolean(page.draft)}
      status={page.status}
      liveSlug={page.slug}
      revisions={revisions ?? []}
      canEdit={staff.permissions.has("pages.edit")}
      canPublish={staff.permissions.has("pages.publish")}
    />
  );
}
