"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { Card, btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { INQUIRY_STATUSES } from "@/lib/inquiries/schema";
import { addNote, convertToClient, deleteInquiry, updateInquiry } from "../actions";

export function InquiryControls(p: { id: string; status: string; assignedTo: string | null; clientId: string | null; staff: { id: string; name: string }[]; canEdit: boolean; canDelete: boolean; canConvert: boolean }) {
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      toast(r.ok ? r.message ?? "Done" : r.error ?? "Failed", r.ok ? "success" : "error");
      if (r.ok) { after?.(); router.refresh(); }
    });
  const sel = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <div className="space-y-6">
      <Card title="Manage">
        <fieldset disabled={!p.canEdit || pending} className="space-y-4">
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">Status</label>
            <select id="status" defaultValue={p.status} className={sel} onChange={(e) => run(() => updateInquiry(p.id, { status: e.target.value }))}>
              {INQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="assign" className="mb-1 block text-xs font-medium text-slate-600">Assigned to</label>
            <select id="assign" defaultValue={p.assignedTo ?? ""} className={sel} onChange={(e) => run(() => updateInquiry(p.id, { assigned_to: e.target.value || null }))}>
              <option value="">— Unassigned —</option>
              {p.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </fieldset>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {p.clientId ? (
            <Link href={`/admin/clients/${p.clientId}`} className={btn("secondary", "sm")}>View client</Link>
          ) : p.canConvert && (
            <button type="button" disabled={pending} className={btn("secondary", "sm")} onClick={() => run(() => convertToClient(p.id))}><UserPlus className="size-3.5" /> Convert to client</button>
          )}
          {p.canDelete && (
            <button type="button" disabled={pending} className={btn("ghost", "sm") + " text-red-600"} onClick={() => confirm("Delete this inquiry permanently?") && run(() => deleteInquiry(p.id), () => router.push("/admin/inquiries"))}>
              <Trash2 className="size-3.5" /> Delete
            </button>
          )}
        </div>
      </Card>
      {p.canEdit && (
        <Card title="Add internal note">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} className={sel} placeholder="Called the client, sent proposal…" aria-label="Note" />
          <button type="button" disabled={pending || !note.trim()} className={btn("primary", "sm") + " mt-2"} onClick={() => run(() => addNote(p.id, note), () => setNote(""))}>
            {pending && <Loader2 className="size-3.5 animate-spin" />} Add note
          </button>
        </Card>
      )}
    </div>
  );
}
