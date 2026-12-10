"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";

const opt = (max: number) => z.string().trim().max(max).optional().default("");
const schema = z.object({
  name: z.string().trim().min(2, "Client name is required").max(150),
  company: opt(150),
  email: z.string().trim().max(200).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email").default(""),
  phone: opt(30),
  website_url: z.string().trim().max(300).refine((v) => v === "" || /^https?:\/\//i.test(v), "Website must start with http(s)://").default(""),
  services: z.array(z.string().trim().max(80)).max(20).default([]),
  status: z.enum(["lead", "active", "paused", "completed", "churned"]),
  project_details: opt(5000),
  notes: opt(5000),
  assigned_to: z.string().uuid().or(z.literal("")).optional().default(""),
});

export async function saveClient(id: string | null, raw: Record<string, unknown>): Promise<ActionResult<{ id?: string }>> {
  return runAction("clients.edit", async (staff) => {
    const p = schema.safeParse(raw);
    if (!p.success) throw new Error(p.error.issues[0].message);
    const v = p.data;
    const row = {
      ...v,
      services: v.services.filter(Boolean),
      company: v.company || null, email: v.email || null, phone: v.phone || null, website_url: v.website_url || null,
      project_details: v.project_details || null, notes: v.notes || null, assigned_to: v.assigned_to || null,
    };
    const db = await serverClient();
    if (id) {
      check(await db.from("clients").update(row).eq("id", id));
      return { message: "Client updated." };
    }
    const created = check(await db.from("clients").insert({ ...row, created_by: staff.id }).select("id").single());
    return { message: "Client added.", data: { id: created.id } };
  });
}

export async function deleteClient(id: string): Promise<ActionResult> {
  return runAction("clients.delete", async () => {
    const db = await serverClient();
    check(await db.from("clients").delete().eq("id", id));
    return { message: "Client deleted." };
  });
}
