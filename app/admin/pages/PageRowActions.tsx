"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Power, Trash2 } from "lucide-react";
import { deletePage, setPageEnabled } from "./actions";
import { useToast } from "@/components/admin/Toast";
import { btn } from "@/components/admin/ui";

export function PageRowActions({ id, slug, enabled, live, canPublish, canDelete }: { id: string; slug: string; enabled: boolean; live: boolean; canPublish: boolean; canDelete: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const r = await fn();
      toast(r.ok ? r.message ?? "Done" : r.error ?? "Failed", r.ok ? "success" : "error");
      router.refresh();
    });
  return (
    <div className="flex justify-end gap-1">
      <Link href={`/admin/pages/${id}`} className={btn("secondary", "sm")}><Pencil className="size-3.5" /> Edit</Link>
      {live && enabled && <a href={`/${slug}`} target="_blank" rel="noopener" className={btn("ghost", "sm")} aria-label="View live page"><ExternalLink className="size-3.5" /></a>}
      {canPublish && slug !== "" && (
        <button type="button" disabled={pending} className={btn("ghost", "sm")} title={enabled ? "Disable page" : "Enable page"} onClick={() => run(() => setPageEnabled(id, !enabled))}>
          <Power className={enabled ? "size-3.5 text-emerald-600" : "size-3.5 text-red-500"} />
        </button>
      )}
      {canDelete && (
        <button type="button" disabled={pending} className={btn("ghost", "sm")} aria-label="Delete page" onClick={() => confirm(`Delete /${slug} permanently?`) && run(() => deletePage(id))}>
          <Trash2 className="size-3.5 text-red-500" />
        </button>
      )}
    </div>
  );
}
