"use client";

import { EntityForm } from "@/components/admin/EntityForm";
import type { Field } from "@/lib/admin/fields";
import { deleteRedirect, saveRedirect } from "../actions";

const FIELDS: Field[] = [
  { name: "source_path", label: "Old URL (path)", type: "text", placeholder: "/old-page", help: "Path only, e.g. /seo-services. Case and trailing slash are ignored." },
  { name: "destination", label: "Destination", type: "url", placeholder: "/services/seo or https://…" },
  { name: "status_code", label: "Redirect type", type: "select", options: [{ value: "301", label: "301 — Permanent (passes SEO value)" }, { value: "302", label: "302 — Temporary" }] },
  { name: "is_enabled", label: "Enabled", type: "boolean" },
  { name: "notes", label: "Notes (internal)", type: "textarea" },
];

export function RedirectForm({ id, initial }: { id: string | null; initial: Record<string, unknown> }) {
  return <EntityForm fields={FIELDS} initial={initial} backHref="/admin/redirects" save={(v) => saveRedirect(id, v)} remove={id ? () => deleteRedirect(id) : undefined} />;
}
