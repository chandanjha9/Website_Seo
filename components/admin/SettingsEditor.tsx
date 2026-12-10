"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { FormBuilder } from "./FormBuilder";
import { Card, btn } from "./ui";
import { useToast } from "./Toast";
import { saveSetting } from "@/app/admin/settings/actions";
import type { Field } from "@/lib/admin/fields";

/** One card per website_settings key, saved independently. */
export function SettingsEditor({ settingKey, title, description, fields, initial }: { settingKey: string; title: string; description?: string; fields: Field[]; initial: Record<string, unknown> }) {
  const [value, setValue] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Card
      title={title}
      actions={
        <button
          type="button"
          disabled={!dirty || pending}
          className={btn("primary", "sm")}
          onClick={() =>
            start(async () => {
              const r = await saveSetting(settingKey, value);
              toast(r.ok ? r.message ?? "Saved" : r.error, r.ok ? "success" : "error");
              if (r.ok) { setDirty(false); router.refresh(); }
            })
          }
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
        </button>
      }
    >
      {description && <p className="mb-4 text-sm text-slate-500">{description}</p>}
      <FormBuilder fields={fields} value={value} onChange={(v) => { setValue(v); setDirty(true); }} idPrefix={settingKey} />
    </Card>
  );
}
