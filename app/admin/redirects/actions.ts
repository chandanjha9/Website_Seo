"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { isValidDestination, normalizePath, validateRedirect } from "@/lib/routing/redirects";

const schema = z.object({
  source_path: z.string().trim().min(2, "Enter the old URL path").max(500),
  destination: z.string().trim().min(1, "Enter the destination").max(1000),
  status_code: z.coerce.number().refine((n) => n === 301 || n === 302, "Choose 301 or 302"),
  is_enabled: z.boolean(),
  notes: z.string().max(500).optional().default(""),
});

export async function saveRedirect(id: string | null, raw: Record<string, unknown>): Promise<ActionResult<{ id?: string }>> {
  return runAction("redirects.manage", async () => {
    const p = schema.safeParse(raw);
    if (!p.success) throw new Error(p.error.issues[0].message);
    const v = { ...p.data, source_path: normalizePath(p.data.source_path) };
    if (!isValidDestination(v.destination)) throw new Error("Destination must be a path starting with / or a full http(s) URL.");
    const db = await serverClient();
    // App-level check gives a friendly message; the DB trigger enforces the same rules.
    const all = (check(await db.from("redirects").select("id, source_path, destination, status_code, is_enabled")) as {
      id: string; source_path: string; destination: string; status_code: 301 | 302; is_enabled: boolean;
    }[]).map((r) => ({ id: r.id, sourcePath: r.source_path, destination: r.destination, statusCode: r.status_code, isEnabled: r.is_enabled }));
    const problem = validateRedirect({ id: id ?? "new", sourcePath: v.source_path, destination: v.destination }, all);
    if (problem) throw new Error(problem);
    if (id) check(await db.from("redirects").update(v).eq("id", id));
    else check(await db.from("redirects").insert(v));
    return { message: "Redirect saved. It takes effect within ~10 seconds." };
  });
}

export async function deleteRedirect(id: string): Promise<ActionResult> {
  return runAction("redirects.manage", async () => {
    const db = await serverClient();
    check(await db.from("redirects").delete().eq("id", id));
    return { message: "Redirect deleted." };
  });
}
