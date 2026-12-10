"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { TAGS } from "@/lib/content/tags";

const schema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  description: z.string().max(1000).default(""),
  banner: z.object({ url: z.string(), alt: z.string().default("") }).nullable().optional(),
  cta: z.object({ label: z.string().max(60).default(""), url: z.string().max(500).default(""), variant: z.string().optional() }).nullable().optional(),
  starts_at: z.string().min(1, "Start date is required"),
  ends_at: z.string().min(1, "End date is required"),
  is_active: z.boolean(),
  placement: z.enum(["top_bar", "homepage_section", "hero_banner"]),
  priority: z.coerce.number().int().min(0).max(1000),
});

export async function saveOffer(id: string | null, raw: Record<string, unknown>): Promise<ActionResult<{ id?: string }>> {
  return runAction("offers.manage", async () => {
    const p = schema.safeParse(raw);
    if (!p.success) throw new Error(p.error.issues[0].message);
    const v = p.data;
    if (Date.parse(v.ends_at) <= Date.parse(v.starts_at)) throw new Error("End date must be after the start date.");
    const cta = v.cta && v.cta.label && v.cta.url ? v.cta : null;
    if (cta && !(cta.url.startsWith("/") || /^https?:\/\//i.test(cta.url) || cta.url === "whatsapp:")) throw new Error("Button link must be a path, http(s) URL or whatsapp:");
    const row = { ...v, cta, banner: v.banner?.url ? v.banner : null };
    const db = await serverClient();
    if (id) check(await db.from("offers").update(row).eq("id", id));
    else check(await db.from("offers").insert(row));
    return { message: "Offer saved — it appears on the site automatically within its date window.", tags: [TAGS.offers] };
  });
}

export async function deleteOffer(id: string): Promise<ActionResult> {
  return runAction("offers.manage", async () => {
    const db = await serverClient();
    check(await db.from("offers").delete().eq("id", id));
    return { message: "Offer deleted.", tags: [TAGS.offers] };
  });
}
