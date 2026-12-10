"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { TAGS } from "@/lib/content/tags";

const url = z.string().trim().max(500).refine((v) => v.startsWith("/") || /^https?:\/\//i.test(v) || v === "#", "Links must start with / or http(s)://");
type Item = { label: string; url: string; description?: string; newTab?: boolean; children?: Item[] };
const item: z.ZodType<Item> = z.lazy(() =>
  z.object({
    label: z.string().trim().min(1, "Every menu item needs a label").max(80),
    url,
    description: z.string().max(160).optional(),
    newTab: z.boolean().optional(),
    children: z.array(item).max(30).optional(),
  }),
);

export async function saveMenu(location: "header" | "footer" | "legal", items: unknown, isEnabled: boolean): Promise<ActionResult> {
  return runAction("menus.manage", async () => {
    const parsed = z.array(item).max(30).safeParse(items);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid menu");
    const db = await serverClient();
    check(await db.from("navigation_menus").upsert({ location, items: parsed.data, is_enabled: isEnabled }, { onConflict: "location" }));
    return { message: "Menu saved — the live website is updated.", tags: [TAGS.menus] };
  });
}
