"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { TAGS } from "@/lib/content/tags";

const linkSchema = z.object({
  id: z.string().uuid().optional(),
  platform: z.enum(["facebook", "instagram", "linkedin", "youtube", "x", "pinterest", "telegram", "custom"]),
  label: z.string().trim().min(1).max(60),
  url: z.string().trim().max(500).regex(/^https?:\/\//i, "URL must start with https://"),
  show_in: z.array(z.enum(["header", "footer", "contact"])).default(["footer"]),
  is_enabled: z.boolean(),
});

/** Saves the full ordered list of social links (insert/update/delete in one go). */
export async function saveSocialLinks(raw: unknown): Promise<ActionResult> {
  return runAction("social.manage", async () => {
    const parsed = z.array(linkSchema).max(30).safeParse(raw);
    if (!parsed.success) throw new Error(parsed.error.issues.map((i) => i.message)[0]);
    const db = await serverClient();
    const existing = check(await db.from("social_links").select("id")) as { id: string }[];
    const keep = new Set(parsed.data.filter((l) => l.id).map((l) => l.id));
    const toDelete = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
    if (toDelete.length) check(await db.from("social_links").delete().in("id", toDelete));
    const rows = parsed.data.map((l, i) => ({ ...l, sort_order: i + 1 }));
    const updates = rows.filter((r) => r.id);
    const inserts = rows.filter((r) => !r.id).map(({ id: _id, ...r }) => r); // eslint-disable-line @typescript-eslint/no-unused-vars
    if (updates.length) check(await db.from("social_links").upsert(updates));
    if (inserts.length) check(await db.from("social_links").insert(inserts));
    return { message: "Social links saved.", tags: [TAGS.social] };
  });
}
