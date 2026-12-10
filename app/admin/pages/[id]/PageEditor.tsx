"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ChevronUp, Eye, EyeOff, Loader2, Plus, Rocket, Save, Trash2, Undo2 } from "lucide-react";
import { FormBuilder } from "@/components/admin/FormBuilder";
import { Badge, Card, StatusBadge, btn, fmtDateTime } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { SECTION_LABELS, SECTION_SCHEMAS, STYLE_FIELDS } from "@/lib/admin/section-schemas";
import { emptyValue, type Field } from "@/lib/admin/fields";
import type { SectionType } from "@/lib/content/types";
import { discardDraft, publishPage, restoreRevision, saveDraft, type PageDoc } from "../actions";
import { cn } from "@/lib/utils";

const PAGE_FIELDS: Field[] = [
  { name: "title", label: "Page title (admin & breadcrumbs)", type: "text", required: true },
  { name: "slug", label: "URL slug", type: "text", help: "Lowercase, hyphens, use / for sub-pages (e.g. services/local-seo). Leave empty only for the homepage." },
  { name: "template", label: "Template", type: "select", options: ["home", "default", "service", "package", "industry", "landing", "legal"].map((v) => ({ value: v, label: v })) },
  { name: "is_enabled", label: "Page is enabled (visible to visitors)", type: "boolean" },
  { name: "disabled_behavior", label: "When disabled, visitors get", type: "select", options: [{ value: "404", label: "404 page" }, { value: "redirect", label: "Redirect" }] },
  { name: "disabled_redirect_url", label: "Redirect URL when disabled", type: "url" },
  { name: "banner", label: "Page banner (not shown on the homepage)", type: "group", fields: [
    { name: "eyebrow", label: "Eyebrow", type: "text" },
    { name: "title", label: "Banner heading", type: "text", help: "Wrap words in *asterisks* to highlight them." },
    { name: "description", label: "Banner description", type: "textarea" },
    { name: "image", label: "Banner background image", type: "image" },
  ] },
];

const SEO_FIELDS: Field[] = [
  { name: "meta_title", label: "Meta title", type: "text", help: "Shown in Google results. Aim for 50–60 characters." },
  { name: "meta_description", label: "Meta description", type: "textarea", help: "Aim for 120–160 characters." },
  { name: "canonical_url", label: "Canonical URL (optional)", type: "url", help: "Leave empty to use this page's own URL." },
  { name: "og_image", label: "Open Graph image URL (optional)", type: "url", help: "Image shown when the page is shared on social media (1200×630)." },
  { name: "robots", label: "Search engine indexing", type: "select", options: [{ value: "index", label: "Index (show in Google)" }, { value: "noindex", label: "Noindex (hide from Google)" }] },
];

type Tab = "sections" | "page" | "seo" | "history";

export function PageEditor(props: {
  id: string;
  initial: PageDoc;
  hasDraft: boolean;
  status: string;
  liveSlug: string;
  revisions: { id: string; note: string | null; created_at: string }[];
  canEdit: boolean;
  canPublish: boolean;
}) {
  const { id, canEdit, canPublish } = props;
  const [doc, setDoc] = useState<PageDoc>(props.initial);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("sections");
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const update = (patch: Partial<PageDoc>) => { setDoc((d) => ({ ...d, ...patch })); setDirty(true); };
  const setSections = (sections: PageDoc["sections"]) => update({ sections });

  // Warn before leaving with unsaved edits
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const run = (label: string, fn: () => Promise<{ ok: boolean; message?: string; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      toast(r.ok ? r.message ?? label : r.error ?? "Failed", r.ok ? "success" : "error");
      if (r.ok) { setDirty(false); after?.(); router.refresh(); }
    });

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= doc.sections.length) return;
    const next = [...doc.sections];
    [next[i], next[j]] = [next[j], next[i]];
    setSections(next);
  };

  const addSection = (type: SectionType) => {
    const s = { client_id: crypto.randomUUID(), type, is_enabled: true, style: { background: "white" }, data: emptyValue(SECTION_SCHEMAS[type]) };
    setSections([...doc.sections, s]);
    setOpen(s.client_id);
    setAdding(false);
  };

  const pageFields = useMemo(() => (doc.slug === "" ? PAGE_FIELDS.filter((f) => !["slug", "is_enabled", "disabled_behavior", "disabled_redirect_url", "banner"].includes(f.name)) : PAGE_FIELDS), [doc.slug]);
  const isHome = props.liveSlug === "";

  return (
    <>
      {/* Toolbar */}
      <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin/pages" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200" aria-label="Back to pages"><ArrowLeft className="size-5" /></Link>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-slate-900">{doc.title || "Untitled"}</h1>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <code className="text-slate-500">/{doc.slug}</code>
              <StatusBadge status={props.status} />
              {(props.hasDraft || dirty) && <Badge color="amber">{dirty ? "unsaved edits" : "unpublished changes"}</Badge>}
              {!doc.is_enabled && <Badge color="red">disabled</Badge>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && props.hasDraft && props.status === "published" && (
            <button type="button" disabled={pending} className={btn("ghost")} onClick={() => confirm("Discard all unpublished changes and go back to the live version?") && run("Discarded", () => discardDraft(id), () => location.reload())}>
              <Undo2 className="size-4" /> Discard
            </button>
          )}
          {canEdit && (
            <button type="button" disabled={pending} className={btn("secondary")} onClick={() => run("Saved", () => saveDraft(id, doc))}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save draft
            </button>
          )}
          {canEdit && (
            <button type="button" disabled={pending} className={btn("secondary")} onClick={() => run("Saved", () => saveDraft(id, doc), () => window.open(`/preview/${id}`, "_blank"))}>
              <Eye className="size-4" /> Preview
            </button>
          )}
          {canPublish && (
            <button type="button" disabled={pending} className={btn("primary")} onClick={() => confirm("Publish these changes to the live website?") && run("Published", () => publishPage(id, doc))}>
              <Rocket className="size-4" /> Publish
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-1 border-b border-slate-200" role="tablist">
        {([["sections", `Sections (${doc.sections.length})`], ["page", "Page settings"], ["seo", "SEO"], ["history", "History"]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === k ? "border-primary text-primary-dark" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {l}
          </button>
        ))}
      </div>

      <fieldset disabled={!canEdit} className="min-w-0">
        {tab === "sections" && (
          <div className="space-y-3">
            {doc.sections.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No sections yet. Add one below.</p>}
            {doc.sections.map((s, i) => {
              const isOpen = open === s.client_id;
              const title = String((s.data as Record<string, unknown>).title ?? "").replace(/\*/g, "");
              return (
                <div key={s.client_id} className={cn("rounded-xl border bg-white shadow-sm", s.is_enabled ? "border-slate-200" : "border-dashed border-slate-300 opacity-70")}>
                  <div className="flex items-center gap-2 px-4 py-3">
                    <span className="grid size-7 place-items-center rounded-md bg-slate-100 text-xs font-semibold text-slate-500">{i + 1}</span>
                    <button type="button" onClick={() => setOpen(isOpen ? null : s.client_id)} className="min-w-0 flex-1 text-left">
                      <span className="block text-sm font-semibold text-slate-800">{SECTION_LABELS[s.type as SectionType]}</span>
                      {title && <span className="block truncate text-xs text-slate-500">{title}</span>}
                    </button>
                    {!s.is_enabled && <Badge color="gray">hidden</Badge>}
                    <button type="button" title={s.is_enabled ? "Hide section" : "Show section"} onClick={() => setSections(doc.sections.map((x) => (x.client_id === s.client_id ? { ...x, is_enabled: !x.is_enabled } : x)))} className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
                      {s.is_enabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </button>
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up"><ChevronUp className="size-4" /></button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === doc.sections.length - 1} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down"><ChevronDown className="size-4" /></button>
                    <button type="button" onClick={() => confirm("Remove this section?") && setSections(doc.sections.filter((x) => x.client_id !== s.client_id))} className="rounded p-1.5 text-red-500 hover:bg-red-50" aria-label="Remove section"><Trash2 className="size-4" /></button>
                  </div>
                  {isOpen && (
                    <div className="space-y-5 border-t border-slate-100 p-4">
                      <FormBuilder
                        fields={SECTION_SCHEMAS[s.type as SectionType]}
                        value={s.data}
                        idPrefix={s.client_id}
                        onChange={(data) => setSections(doc.sections.map((x) => (x.client_id === s.client_id ? { ...x, data } : x)))}
                      />
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Section style</p>
                        <FormBuilder fields={STYLE_FIELDS} value={s.style} idPrefix={`${s.client_id}-style`} onChange={(style) => setSections(doc.sections.map((x) => (x.client_id === s.client_id ? { ...x, style } : x)))} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {canEdit && (adding ? (
              <Card title="Add a section" actions={<button type="button" className="text-sm text-slate-500" onClick={() => setAdding(false)}>Cancel</button>}>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {(Object.keys(SECTION_LABELS) as SectionType[]).map((t) => (
                    <button key={t} type="button" onClick={() => addSection(t)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm hover:border-primary hover:bg-primary-soft">
                      {SECTION_LABELS[t]}
                    </button>
                  ))}
                </div>
              </Card>
            ) : (
              <button type="button" onClick={() => setAdding(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-4 text-sm font-medium text-slate-600 hover:border-primary hover:text-primary-dark">
                <Plus className="size-4" /> Add section
              </button>
            ))}
          </div>
        )}

        {tab === "page" && (
          <Card>
            <FormBuilder fields={pageFields} value={doc} onChange={(v) => update(v as Partial<PageDoc>)} idPrefix="page" />
            {isHome && <p className="mt-4 text-xs text-slate-500">This is the homepage: its URL, banner and visibility can&apos;t be changed (use maintenance mode to take the site offline).</p>}
          </Card>
        )}

        {tab === "seo" && (
          <Card>
            <FormBuilder fields={SEO_FIELDS} value={doc} onChange={(v) => update(v as Partial<PageDoc>)} idPrefix="seo" />
            <div className="mt-5 rounded-lg border border-slate-200 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Google preview</p>
              <p className="truncate text-[0.8rem] text-slate-600">yoursite.com/{doc.slug}</p>
              <p className="truncate text-lg text-[#1a0dab]">{(doc.meta_title || doc.title).replace(/\*/g, "")}</p>
              <p className="line-clamp-2 text-sm text-slate-600">{doc.meta_description || "Add a meta description to control this text."}</p>
              <p className="mt-2 text-xs text-slate-400">Title: {(doc.meta_title || doc.title).length} chars · Description: {doc.meta_description?.length ?? 0} chars</p>
            </div>
          </Card>
        )}
      </fieldset>

      {tab === "history" && (
        <Card title="Published versions" actions={<span className="text-xs text-slate-500">A snapshot is saved every time you publish</span>}>
          {props.revisions.length === 0 ? (
            <p className="text-sm text-slate-500">No earlier versions yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {props.revisions.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>{fmtDateTime(r.created_at)} <span className="text-slate-400">· {r.note}</span></span>
                  {canEdit && (
                    <button type="button" disabled={pending} className={btn("secondary", "sm")} onClick={() => confirm("Load this version into the draft? Your current draft will be replaced.") && run("Loaded", () => restoreRevision(id, r.id), () => location.reload())}>
                      Load into draft
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
