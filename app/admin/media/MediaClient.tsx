"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, Trash2, Upload } from "lucide-react";
import { deleteMedia, updateMediaAlt, uploadMedia } from "./actions";
import { btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { ACCEPT_ATTR, prepareImageUpload } from "@/lib/media/prepare-upload";

export function MediaUploader() {
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  return (
    <>
      <input
        ref={ref}
        type="file"
        multiple
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          start(async () => {
            for (const f of files) {
              const prepared = await prepareImageUpload(f);
              if (!prepared.ok) {
                toast(prepared.error, "error");
                continue;
              }
              const fd = new FormData();
              fd.set("file", prepared.file);
              fd.set("folder", "library");
              try {
                const r = await uploadMedia(fd);
                toast(r.ok ? `Uploaded ${f.name}${prepared.note ? ` — ${prepared.note}` : ""}` : `${f.name}: ${r.error}`, r.ok ? "success" : "error");
              } catch {
                toast(`${f.name}: upload failed. Check your connection and that the image is under 5 MB.`, "error");
              }
            }
            router.refresh();
            if (ref.current) ref.current.value = "";
          });
        }}
      />
      <button type="button" className={btn()} disabled={pending} onClick={() => ref.current?.click()}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload images
      </button>
    </>
  );
}

interface Item { id: string; url: string; alt_text: string; mime_type: string; size_bytes: number; width: number | null; height: number | null; folder: string; created_at: string }

export function MediaGrid({ items }: { items: Item[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((m) => <MediaCard key={m.id} item={m} />)}
    </ul>
  );
}

function MediaCard({ item }: { item: Item }) {
  const [alt, setAlt] = useState(item.alt_text);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  return (
    <li className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.url} alt={item.alt_text} className="aspect-video w-full bg-slate-100 object-contain" loading="lazy" />
      <div className="space-y-2 p-3">
        <p className="text-xs text-slate-500">{item.width}×{item.height} · {(item.size_bytes / 1024).toFixed(0)} KB · {item.folder}</p>
        <input aria-label="Alt text" value={alt} onChange={(e) => setAlt(e.target.value)} onBlur={() => alt !== item.alt_text && start(async () => { const r = await updateMediaAlt(item.id, alt); toast(r.ok ? "Alt text saved" : r.error, r.ok ? "success" : "error"); })} className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs" placeholder="Alt text" />
        <div className="flex gap-2">
          <button type="button" className={btn("secondary", "sm")} onClick={() => { navigator.clipboard.writeText(item.url); toast("URL copied", "success"); }}><Copy className="size-3.5" /> Copy URL</button>
          <button
            type="button"
            className={btn("ghost", "sm") + " text-red-600"}
            disabled={pending}
            onClick={() => {
              if (!confirm("Delete this image permanently?")) return;
              start(async () => {
                const r = await deleteMedia(item.id);
                toast(r.ok ? r.message ?? "Deleted" : r.error, r.ok ? "success" : "error");
                router.refresh();
              });
            }}
          >
            <Trash2 className="size-3.5" /> Delete
          </button>
        </div>
      </div>
    </li>
  );
}
