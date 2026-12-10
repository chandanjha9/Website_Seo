"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { createPage } from "../actions";
import { btn } from "@/components/admin/ui";
import type { ActionResult } from "@/lib/admin/action";

const toSlug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9/]+/g, "-").replace(/-+/g, "-").replace(/(^-|-$)/g, "");

export function NewPageForm() {
  const [state, action, pending] = useActionState<ActionResult, FormData>(createPage, { ok: true });
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const cls = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="title" className="mb-1 block text-xs font-medium text-slate-600">Page title *</label>
        <input id="title" name="title" required value={title} onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(toSlug(e.target.value)); }} className={cls} />
      </div>
      <div>
        <label htmlFor="slug" className="mb-1 block text-xs font-medium text-slate-600">URL slug *</label>
        <div className="flex items-center rounded-lg border border-slate-300 pl-3 text-sm">
          <span className="text-slate-400">/</span>
          <input id="slug" name="slug" required value={slug} onChange={(e) => { setTouched(true); setSlug(e.target.value.toLowerCase()); }} className="w-full rounded-r-lg px-1 py-2 outline-none" placeholder="services/local-seo" />
        </div>
      </div>
      <div>
        <label htmlFor="template" className="mb-1 block text-xs font-medium text-slate-600">Template</label>
        <select id="template" name="template" className={cls} defaultValue="default">
          <option value="default">Default</option>
          <option value="service">Service</option>
          <option value="package">Package</option>
          <option value="industry">Industry</option>
          <option value="landing">Landing page</option>
          <option value="legal">Legal</option>
        </select>
      </div>
      {!state.ok && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className={btn()}>{pending && <Loader2 className="size-4 animate-spin" />} Create draft page</button>
    </form>
  );
}
