"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { FormBuilder } from "@/components/admin/FormBuilder";
import { Card, btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import type { Field } from "@/lib/admin/fields";
import { saveSocialLinks } from "./actions";

const FIELDS: Field[] = [{ name: "links", label: "Social profiles", type: "list", itemLabel: "Profile", fields: [
  { name: "label", label: "Label", type: "text" },
  { name: "platform", label: "Platform", type: "select", options: ["facebook", "instagram", "linkedin", "youtube", "x", "pinterest", "telegram", "custom"].map((p) => ({ value: p, label: p === "x" ? "X (Twitter)" : p[0].toUpperCase() + p.slice(1) })) },
  { name: "url", label: "Profile URL", type: "url" },
  { name: "is_enabled", label: "Enabled", type: "boolean" },
  { name: "show_in", label: "Show in (footer / header / contact — one per line)", type: "strings" },
] }];

export function SocialEditor({ initial }: { initial: Record<string, unknown>[] }) {
  const [value, setValue] = useState<Record<string, unknown>>({ links: initial });
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Card
      title="Social media links"
      actions={
        <button type="button" disabled={!dirty || pending} className={btn("primary", "sm")} onClick={() => start(async () => {
          const links = (value.links as Record<string, unknown>[]).map((l) => ({ ...l, platform: l.platform || "custom", show_in: (l.show_in as string[])?.length ? l.show_in : ["footer"] }));
          const r = await saveSocialLinks(links);
          toast(r.ok ? r.message ?? "Saved" : r.error, r.ok ? "success" : "error");
          if (r.ok) { setDirty(false); router.refresh(); }
        })}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
        </button>
      }
    >
      <p className="mb-4 text-sm text-slate-500">Icons appear in the website footer (and wherever “show in” includes them). Disabled links are hidden instantly.</p>
      <FormBuilder fields={FIELDS} value={value} onChange={(v) => { setValue(v); setDirty(true); }} idPrefix="social" />
    </Card>
  );
}
