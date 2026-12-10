"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, row, runAction, type ActionResult } from "@/lib/admin/action";
import { INQUIRY_STATUSES } from "@/lib/inquiries/schema";

export async function updateInquiry(id: string, patch: { status?: string; assigned_to?: string | null }): Promise<ActionResult> {
  return runAction("inquiries.edit", async () => {
    const p = z.object({ status: z.enum(INQUIRY_STATUSES).optional(), assigned_to: z.string().uuid().nullable().optional() }).safeParse(patch);
    if (!p.success) throw new Error("Invalid update.");
    const db = await serverClient();
    check(await db.from("inquiries").update(p.data).eq("id", id));
    return { message: "Inquiry updated." };
  });
}

export async function addNote(id: string, body: string): Promise<ActionResult> {
  return runAction("inquiries.edit", async (staff) => {
    const text = body.trim();
    if (!text) throw new Error("Write a note first.");
    if (text.length > 5000) throw new Error("Note is too long.");
    const db = await serverClient();
    check(await db.from("inquiry_notes").insert({ inquiry_id: id, author_id: staff.id, body: text }));
    return { message: "Note added." };
  });
}

/** Creates a client from the inquiry (or links the existing client with the same email) and marks it converted. */
export async function convertToClient(id: string): Promise<ActionResult<{ id?: string }>> {
  return runAction("clients.edit", async (staff) => {
    const db = await serverClient();
    const q = row(await db.from("inquiries").select("*").eq("id", id).maybeSingle(), "Inquiry");
    let clientId = q.client_id as string | null;
    if (!clientId) {
      // Escape LIKE wildcards so the email is matched literally (case-insensitive).
      const literal = String(q.email).replace(/[%_\\]/g, (c) => `\\${c}`);
      const existing = (await db.from("clients").select("id").ilike("email", literal).limit(1).maybeSingle()).data;
      clientId = existing?.id ?? null;
    }
    if (!clientId) {
      const c = check(await db.from("clients").insert({
        name: q.name, email: q.email, phone: q.phone, website_url: q.website && /^https?:\/\//.test(q.website) ? q.website : q.website ? `https://${q.website}` : null,
        services: q.service ? [q.service] : [], status: "active", project_details: q.message, created_by: staff.id,
      }).select("id").single());
      clientId = c.id;
    }
    check(await db.from("inquiries").update({ client_id: clientId, status: "converted" }).eq("id", id));
    return { message: "Converted to client.", data: { id: clientId ?? undefined } };
  });
}

export async function deleteInquiry(id: string): Promise<ActionResult> {
  return runAction("inquiries.delete", async () => {
    const db = await serverClient();
    check(await db.from("inquiries").delete().eq("id", id));
    return { message: "Inquiry deleted." };
  });
}
