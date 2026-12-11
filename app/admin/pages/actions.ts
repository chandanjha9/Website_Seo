"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { cleanSectionData } from "@/lib/admin/sanitize";
import { normalizeSectionData } from "@/lib/admin/section-schemas";
import { TAGS } from "@/lib/content/tags";
import type { SectionType } from "@/lib/content/types";

const SLUG = /^$|^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;
const SECTION_TYPES = ["hero","stats","trust_strip","card_grid","pricing","pricing_table","process","testimonials","case_studies","faq","cta","rich_text","tools","offers","blog_feed","contact_form","project_form","logo_carousel"] as const;

const urlish = z.string().max(500).refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v), "Must be a path (/…) or http(s) URL");

const docSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().trim().max(200).regex(SLUG, "Slug: lowercase letters, numbers, hyphens; use / for sub-pages"),
  template: z.enum(["home", "default", "service", "package", "industry", "legal", "landing"]),
  is_enabled: z.boolean(),
  disabled_behavior: z.enum(["404", "redirect"]),
  disabled_redirect_url: urlish.optional().default(""),
  banner: z.object({ eyebrow: z.string().max(200).optional(), title: z.string().max(300).optional(), description: z.string().max(1000).optional(), image: z.any().optional() }).nullable().optional(),
  meta_title: z.string().max(200).optional().default(""),
  meta_description: z.string().max(400).optional().default(""),
  canonical_url: urlish.optional().default(""),
  og_image: z.string().max(500).optional().default(""),
  robots: z.enum(["index", "noindex"]),
  sections: z.array(z.object({
    client_id: z.string().max(60),
    type: z.enum(SECTION_TYPES),
    is_enabled: z.boolean(),
    style: z.record(z.string(), z.any()).default({}),
    data: z.record(z.string(), z.any()).default({}),
  })).max(60),
});
export type PageDoc = z.infer<typeof docSchema>;

function parseDoc(raw: unknown): PageDoc {
  const r = docSchema.safeParse(raw);
  if (!r.success) throw new Error(r.error.issues.map((i) => `${i.path.join(".") || "page"}: ${i.message}`).slice(0, 3).join("; "));
  const doc = r.data;
  if (doc.disabled_behavior === "redirect" && !doc.disabled_redirect_url) throw new Error("Enter a redirect URL for the disabled page, or choose 404.");
  doc.sections = doc.sections.map((s) => ({ ...s, data: cleanSectionData(normalizeSectionData(s.type as SectionType, s.data)) }));
  return doc;
}

export async function createPage(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  let newId = "";
  const res = await runAction("pages.edit", async (staff) => {
    const title = String(form.get("title") ?? "").trim();
    const slug = String(form.get("slug") ?? "").trim().toLowerCase();
    const template = String(form.get("template") ?? "default");
    if (!title) throw new Error("Title is required.");
    if (!slug || !SLUG.test(slug)) throw new Error("Enter a valid URL slug, e.g. services/local-seo");
    const db = await serverClient();
    const draft: PageDoc = {
      title, slug, template: template as PageDoc["template"], is_enabled: true, disabled_behavior: "404", disabled_redirect_url: "",
      banner: { title, description: "" }, meta_title: title, meta_description: "", canonical_url: "", og_image: "", robots: "index",
      sections: [{ client_id: crypto.randomUUID(), type: "rich_text", is_enabled: true, style: { background: "white" }, data: { title: "", html: "<p>Start writing…</p>" } }],
    };
    const row = check(
      await db.from("pages").insert({ title, slug, template, status: "draft", banner: draft.banner, draft, draft_updated_at: new Date().toISOString(), created_by: staff.id, updated_by: staff.id }).select("id").single(),
    );
    newId = row.id;
  });
  if (res.ok) redirect(`/admin/pages/${newId}`);
  return res;
}

/** The homepage keeps slug "" and can't be disabled, whatever the client sends. */
async function protectHome(db: Awaited<ReturnType<typeof serverClient>>, id: string, doc: PageDoc) {
  const cur = check(await db.from("pages").select("slug").eq("id", id).single());
  if (cur.slug === "") {
    doc.slug = "";
    doc.is_enabled = true;
    doc.template = "home";
  } else if (doc.slug === "") {
    throw new Error("Only the homepage can have an empty URL slug.");
  }
  return cur.slug as string;
}

export async function saveDraft(id: string, raw: unknown): Promise<ActionResult> {
  return runAction("pages.edit", async (staff) => {
    const doc = parseDoc(raw);
    const db = await serverClient();
    await protectHome(db, id, doc);
    check(await db.from("pages").update({ draft: doc, draft_updated_at: new Date().toISOString(), updated_by: staff.id }).eq("id", id));
    return { message: "Draft saved. Use Preview to check it, then Publish to make it live." };
  });
}

export async function publishPage(id: string, raw: unknown): Promise<ActionResult> {
  return runAction("pages.publish", async (staff) => {
    const doc = parseDoc(raw);
    const db = await serverClient();
    const beforeSlug = await protectHome(db, id, doc);
    check(await db.from("pages").update({ draft: doc, draft_updated_at: new Date().toISOString(), updated_by: staff.id }).eq("id", id));
    check(await db.rpc("publish_page", { p_page_id: id }));
    return { message: "Published! The live website has been updated.", tags: [TAGS.pages, TAGS.page(beforeSlug), TAGS.page(doc.slug)] };
  });
}

export async function discardDraft(id: string): Promise<ActionResult> {
  return runAction("pages.edit", async () => {
    const db = await serverClient();
    const p = check(await db.from("pages").select("status").eq("id", id).single());
    if (p.status !== "published") throw new Error("This page has never been published, so there is no live version to go back to.");
    check(await db.from("pages").update({ draft: null, draft_updated_at: null }).eq("id", id));
    return { message: "Unpublished changes discarded." };
  });
}

/** Quick enable/disable from the list — a live change, so it requires publish permission. */
export async function setPageEnabled(id: string, enabled: boolean): Promise<ActionResult> {
  return runAction("pages.publish", async () => {
    const db = await serverClient();
    const p = check(await db.from("pages").select("slug").eq("id", id).single());
    if (p.slug === "" && !enabled) throw new Error("The homepage can't be disabled. Use maintenance mode instead.");
    check(await db.from("pages").update({ is_enabled: enabled }).eq("id", id));
    return { message: enabled ? "Page enabled." : "Page disabled — visitors now get the configured 404/redirect.", tags: [TAGS.pages, TAGS.page(p.slug)] };
  });
}

export async function deletePage(id: string): Promise<ActionResult> {
  return runAction("pages.delete", async () => {
    const db = await serverClient();
    const p = check(await db.from("pages").select("slug").eq("id", id).single());
    if (p.slug === "") throw new Error("The homepage can't be deleted.");
    check(await db.from("pages").delete().eq("id", id));
    return { message: "Page deleted.", tags: [TAGS.pages, TAGS.page(p.slug)] };
  });
}

/** Loads a saved revision into the draft (review, then publish to roll back). */
export async function restoreRevision(pageId: string, revisionId: string): Promise<ActionResult> {
  return runAction("pages.edit", async () => {
    const db = await serverClient();
    const rev = check(await db.from("content_revisions").select("snapshot").eq("id", revisionId).eq("entity_id", pageId).single());
    const s = rev.snapshot as Record<string, unknown> & { sections?: Record<string, unknown>[] };
    const doc = {
      title: s.title, slug: s.slug, template: s.template, is_enabled: s.is_enabled, disabled_behavior: s.disabled_behavior,
      disabled_redirect_url: s.disabled_redirect_url ?? "", banner: s.banner ?? null, meta_title: s.meta_title ?? "",
      meta_description: s.meta_description ?? "", canonical_url: s.canonical_url ?? "", og_image: s.og_image ?? "", robots: s.robots,
      sections: (s.sections ?? []).map((x) => ({ client_id: String(x.id), type: x.type, is_enabled: x.is_enabled, style: x.style ?? {}, data: x.data ?? {} })),
    };
    check(await db.from("pages").update({ draft: doc, draft_updated_at: new Date().toISOString() }).eq("id", pageId));
    return { message: "Revision loaded into the draft. Review it, then Publish to roll back." };
  });
}
