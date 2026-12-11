"use client";

import { useRef, useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { CTA_VARIANTS, emptyValue, type Field } from "@/lib/admin/fields";
import { uploadMedia } from "@/app/admin/media/actions";
import { ICON_NAMES } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { ACCEPT_ATTR, prepareImageUpload } from "@/lib/media/prepare-upload";
import { TextEditor } from "./TextEditor";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Obj = Record<string, any>;

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const labelCls = "mb-1 block text-xs font-medium text-slate-600";

/** Renders a form for `fields`, editing `value` (a JSON object) and reporting changes via onChange. */
export function FormBuilder({ fields, value, onChange, idPrefix = "f" }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void; idPrefix?: string }) {
  const set = (name: string, v: unknown) => onChange({ ...value, [name]: v });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map((f) => {
        const id = `${idPrefix}-${f.name}`;
        const wide = ["textarea", "html", "list", "group", "strings", "image", "cta"].includes(f.type);
        return (
          <div key={f.name} className={cn(wide && "md:col-span-2")}>
            <FieldInput field={f} id={id} value={value?.[f.name]} onChange={(v) => set(f.name, v)} />
            {"help" in f && f.help && <p className="mt-1 text-xs text-slate-400">{f.help}</p>}
          </div>
        );
      })}
    </div>
  );
}

function FieldInput({ field: f, id, value, onChange }: { field: Field; id: string; value: any; onChange: (v: any) => void }) {
  switch (f.type) {
    case "text":
    case "url":
    case "color":
    case "datetime":
      return (
        <>
          <label htmlFor={id} className={labelCls}>{f.label}{f.required && " *"}</label>
          <div className="flex gap-2">
            {f.type === "color" && <input type="color" aria-label={`${f.label} picker`} value={/^#[0-9a-f]{6}$/i.test(value ?? "") ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 rounded border border-slate-300" />}
            <input
              id={id}
              type={f.type === "url" ? "text" : f.type === "datetime" ? "datetime-local" : "text"}
              value={f.type === "datetime" ? toLocalInput(value) : value ?? ""}
              onChange={(e) => onChange(f.type === "datetime" ? fromLocalInput(e.target.value) : e.target.value)}
              placeholder={f.placeholder ?? (f.type === "url" ? "/page or https://…" : undefined)}
              className={input}
            />
          </div>
        </>
      );
    case "number":
      return (
        <>
          <label htmlFor={id} className={labelCls}>{f.label}</label>
          <input id={id} type="number" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} className={input} />
        </>
      );
    case "textarea":
    case "html":
      return (
        <>
          <label htmlFor={id} className={labelCls}>{f.label}{f.type === "html" && <span className="ml-1 font-normal text-slate-400">(HTML: p, h2, h3, ul, ol, li, a, strong, em…)</span>}</label>
          {f.type === "html" || f.links ? (
            <TextEditor id={id} mode={f.type === "html" ? "html" : "text"} value={value ?? ""} onChange={onChange} placeholder={f.placeholder} />
          ) : (
            <textarea id={id} rows={3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} className={input} />
          )}
        </>
      );
    case "icon":
      return (
        <>
          <label htmlFor={id} className={labelCls}>{f.label}</label>
          <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={input}>
            <option value="">— none —</option>
            {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </>
      );
    case "boolean":
      return (
        <label className="flex items-center gap-2 pt-5 text-sm text-slate-700">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
          {f.label}
        </label>
      );
    case "select":
      return (
        <>
          <label htmlFor={id} className={labelCls}>{f.label}</label>
          <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={input}>
            {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </>
      );
    case "strings":
      return (
        <>
          <label htmlFor={id} className={labelCls}>{f.label} <span className="font-normal text-slate-400">(one per line)</span></label>
          <textarea id={id} rows={4} value={(value ?? []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} onBlur={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} className={input} placeholder={f.placeholder} />
        </>
      );
    case "cta":
      return (
        <fieldset className="rounded-lg border border-slate-200 p-3">
          <legend className="px-1 text-xs font-medium text-slate-600">{f.label}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <input aria-label={`${f.label} label`} placeholder="Button text" value={value?.label ?? ""} onChange={(e) => onChange({ ...value, label: e.target.value })} className={input} />
            <input aria-label={`${f.label} link`} placeholder="/contact, https://… or whatsapp:" value={value?.url ?? ""} onChange={(e) => onChange({ ...value, url: e.target.value })} className={input} />
            <select aria-label={`${f.label} style`} value={value?.variant ?? "primary"} onChange={(e) => onChange({ ...value, variant: e.target.value })} className={input}>
              {CTA_VARIANTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">Use the link <code>whatsapp:</code> to open the configured WhatsApp chat.</p>
        </fieldset>
      );
    case "image":
      return <ImageField label={f.label} value={value} onChange={onChange} />;
    case "group":
      return (
        <fieldset className="rounded-lg border border-slate-200 p-4">
          <legend className="px-1 text-xs font-semibold text-slate-700">{f.label}</legend>
          <FormBuilder fields={f.fields} value={value ?? {}} onChange={onChange} idPrefix={id} />
        </fieldset>
      );
    case "list":
      return <ListField field={f} id={id} value={value ?? []} onChange={onChange} />;
  }
}

function ListField({ field, id, value, onChange }: { field: Extract<Field, { type: "list" }>; id: string; value: Obj[]; onChange: (v: Obj[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setOpen(j);
  };
  const titleOf = (item: Obj, i: number) => {
    const first = field.fields.find((f) => ["text", "textarea"].includes(f.type));
    const t = first ? String(item?.[first.name] ?? "") : "";
    return t ? t.replace(/\*/g, "").slice(0, 60) : `${field.itemLabel ?? "Item"} ${i + 1}`;
  };
  return (
    <div>
      <p className={labelCls}>{field.label} <span className="font-normal text-slate-400">({value.length})</span></p>
      <ul className="space-y-2">
        {value.map((item, i) => (
          <li key={i} className="rounded-lg border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-1 px-3 py-2">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex-1 truncate text-left text-sm font-medium text-slate-700">
                {titleOf(item, i)}
              </button>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30" aria-label="Move up"><ChevronUp className="size-4" /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30" aria-label="Move down"><ChevronDown className="size-4" /></button>
              <button type="button" onClick={() => { onChange(value.filter((_, j) => j !== i)); setOpen(null); }} className="rounded p-1 text-red-500 hover:bg-white" aria-label="Remove"><Trash2 className="size-4" /></button>
            </div>
            {open === i && (
              <div className="border-t border-slate-200 bg-white p-3">
                <FormBuilder fields={field.fields} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} idPrefix={`${id}-${i}`} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => { onChange([...value, emptyValue(field.fields)]); setOpen(value.length); }} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary-dark hover:underline">
        <Plus className="size-4" /> Add {field.itemLabel?.toLowerCase() ?? "item"}
      </button>
    </div>
  );
}

function ImageField({ label, value, onChange }: { label: string; value: Obj | null; onChange: (v: Obj | null) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const upload = (original: File) => {
    setError(null);
    setNote(null);
    start(async () => {
      const prepared = await prepareImageUpload(original);
      if (fileRef.current) fileRef.current.value = "";
      if (!prepared.ok) return setError(prepared.error);
      const fd = new FormData();
      fd.set("file", prepared.file);
      fd.set("folder", "content");
      try {
        const res = await uploadMedia(fd);
        if (res.ok && res.data) {
          onChange({ url: res.data.url, alt: value?.alt || original.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "), width: res.data.width, height: res.data.height });
          if (prepared.note) setNote(prepared.note);
        } else if (!res.ok) setError(res.error);
      } catch {
        setError("Upload failed. Check your connection and that the image is under 5 MB.");
      }
    });
  };
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <p className={labelCls}>{label}</p>
      <div className="flex flex-wrap items-start gap-4">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-xs text-slate-400">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value?.url ? <img src={value.url} alt="" className="size-full object-cover" /> : "No image"}
        </div>
        <div className="min-w-[220px] flex-1 space-y-2">
          <input aria-label={`${label} URL`} placeholder="Image URL" value={value?.url ?? ""} onChange={(e) => onChange(e.target.value ? { ...(value ?? { alt: "" }), url: e.target.value } : null)} className={input} />
          <input aria-label={`${label} alt text`} placeholder="Alt text (describe the image for SEO & accessibility)" value={value?.alt ?? ""} onChange={(e) => onChange({ ...(value ?? { url: "" }), alt: e.target.value })} className={input} disabled={!value?.url} />
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept={ACCEPT_ATTR} className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />} {value?.url ? "Replace" : "Upload"}
            </button>
            {value?.url && (
              <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-red-600 hover:bg-red-50"><X className="size-3.5" /> Remove</button>
            )}
          </div>
          <p className="text-xs text-slate-400">PNG, JPG, WebP, AVIF or GIF · max 5 MB. Large photos are optimised automatically.</p>
          {note && <p className="text-xs text-emerald-600">{note}</p>}
          {error && <p role="alert" className="rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function toLocalInput(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}
function fromLocalInput(v: string) {
  return v ? new Date(v).toISOString() : "";
}
