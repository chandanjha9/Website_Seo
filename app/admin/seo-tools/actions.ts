"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { TAGS } from "@/lib/content/tags";

export async function updateTool(key: string, patch: { is_enabled?: boolean; daily_limit?: number }): Promise<ActionResult> {
  return runAction("seo_tools.manage", async () => {
    const p = z.object({ is_enabled: z.boolean().optional(), daily_limit: z.number().int().min(0).max(100000).optional() }).parse(patch);
    const db = await serverClient();
    check(await db.from("seo_tools").update(p).eq("key", key));
    return { message: "Tool updated.", tags: [TAGS.tools] };
  });
}
