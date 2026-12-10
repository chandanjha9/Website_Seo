"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Trash2 } from "lucide-react";
import { FormBuilder } from "./FormBuilder";
import { Card, btn } from "./ui";
import { useToast } from "./Toast";
import type { Field } from "@/lib/admin/fields";
import type { ActionResult } from "@/lib/admin/action";

/** Generic create/edit form for a single record, backed by server actions. */
export function EntityForm({
  fields, initial, save, remove, backHref, saveLabel = "Save", deleteConfirm = "Delete this item permanently?",
}: {
  fields: Field[];
  initial: Record<string, unknown>;
  save: (value: Record<string, unknown>) => Promise<ActionResult<{ id?: string }>>;
  remove?: () => Promise<ActionResult>;
  backHref: string;
  saveLabel?: string;
  deleteConfirm?: string;
}) {
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();
  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const r = await save(value);
            if (r.ok) { toast(r.message ?? "Saved", "success"); router.push(backHref); router.refresh(); }
            else setError(r.error);
          });
        }}
      >
        <FormBuilder fields={fields} value={value} onChange={setValue} />
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={btn()}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {saveLabel}</button>
            <button type="button" className={btn("ghost")} onClick={() => router.push(backHref)}>Cancel</button>
          </div>
          {remove && (
            <button type="button" disabled={pending} className={btn("ghost") + " text-red-600"} onClick={() => confirm(deleteConfirm) && start(async () => {
              const r = await remove();
              if (r.ok) { toast(r.message ?? "Deleted", "success"); router.push(backHref); router.refresh(); }
              else setError(r.error);
            })}>
              <Trash2 className="size-4" /> Delete
            </button>
          )}
        </div>
      </form>
    </Card>
  );
}
