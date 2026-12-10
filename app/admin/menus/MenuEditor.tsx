"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { FormBuilder } from "@/components/admin/FormBuilder";
import { Card, btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import type { Field } from "@/lib/admin/fields";
import { saveMenu } from "./actions";

const link: Field[] = [
  { name: "label", label: "Label", type: "text" },
  { name: "url", label: "Link", type: "url" },
  { name: "description", label: "Short description (mega menu)", type: "text" },
  { name: "newTab", label: "Open in new tab", type: "boolean" },
];

const SCHEMAS: Record<string, Field[]> = {
  header: [{ name: "items", label: "Top-level items", type: "list", itemLabel: "Menu item", fields: [
    { name: "label", label: "Label", type: "text" },
    { name: "url", label: "Link (used when there is no dropdown)", type: "url" },
    { name: "children", label: "Dropdown columns (leave empty for a plain link)", type: "list", itemLabel: "Column", fields: [
      { name: "label", label: "Column heading", type: "text" },
      { name: "url", label: "Heading link", type: "url" },
      { name: "children", label: "Links", type: "list", itemLabel: "Link", fields: link },
    ] },
  ] }],
  footer: [{ name: "items", label: "Footer columns", type: "list", itemLabel: "Column", fields: [
    { name: "label", label: "Column heading", type: "text" },
    { name: "url", label: "Heading link", type: "url" },
    { name: "children", label: "Links", type: "list", itemLabel: "Link", fields: link.slice(0, 2) },
  ] }],
  legal: [{ name: "items", label: "Legal links (bottom bar)", type: "list", itemLabel: "Link", fields: link.slice(0, 2) }],
};

export function MenuEditor({ location, title, initialItems, initialEnabled }: { location: "header" | "footer" | "legal"; title: string; initialItems: unknown[]; initialEnabled: boolean }) {
  const [value, setValue] = useState<Record<string, unknown>>({ items: initialItems, enabled: initialEnabled });
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Card
      title={title}
      actions={
        <button type="button" disabled={!dirty || pending} className={btn("primary", "sm")} onClick={() => start(async () => {
          const r = await saveMenu(location, value.items, Boolean(value.enabled));
          toast(r.ok ? r.message ?? "Saved" : r.error, r.ok ? "success" : "error");
          if (r.ok) setDirty(false);
        })}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
        </button>
      }
    >
      <FormBuilder
        fields={[{ name: "enabled", label: "Menu enabled", type: "boolean" }, ...SCHEMAS[location]]}
        value={value}
        onChange={(v) => { setValue(v); setDirty(true); }}
        idPrefix={`menu-${location}`}
      />
    </Card>
  );
}
