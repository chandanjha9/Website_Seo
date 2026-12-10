import "server-only";
import { updateTag } from "next/cache";
import { PermissionError, requireAction, type Staff } from "@/lib/auth/dal";

export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string };

/** Maps Postgres/PostgREST errors to friendly messages. */
export function friendlyDbError(message: string): string {
  if (/duplicate key.*slug/i.test(message)) return "That URL slug is already in use.";
  if (/duplicate key.*source_path/i.test(message)) return "A redirect for this source URL already exists.";
  if (/duplicate key/i.test(message)) return "This item already exists.";
  if (/row-level security|permission denied/i.test(message)) return "You don't have permission to do this.";
  if (/violates check constraint "offers_window"/i.test(message)) return "End date must be after start date.";
  if (/violates check constraint/i.test(message)) return "Some values are invalid. Please check the form.";
  if (/foreign key/i.test(message)) return "This item is linked to other records.";
  return message;
}

/**
 * Wraps an admin server action: checks the permission, runs it, maps errors,
 * then invalidates the given cache tags so the public site updates immediately.
 */
export async function runAction<T>(
  permission: string,
  fn: (staff: Staff) => Promise<{ message?: string; data?: T; tags?: string[] } | void>,
): Promise<ActionResult<T>> {
  try {
    const staff = await requireAction(permission);
    const res = (await fn(staff)) || {};
    for (const tag of res.tags ?? []) updateTag(tag);
    return { ok: true, message: res.message, data: res.data };
  } catch (e) {
    if (e instanceof PermissionError) return { ok: false, error: e.message };
    const msg = e instanceof Error ? e.message : String(e);
    // Let Next.js redirects/notFound propagate
    if (msg === "NEXT_REDIRECT" || (e as { digest?: string })?.digest?.startsWith("NEXT_")) throw e;
    console.error("[admin action]", msg);
    return { ok: false, error: friendlyDbError(msg) };
  }
}

/** Throws on a Supabase error (or a missing row) so runAction can report it. */
export function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null || res.data === undefined) return undefined as unknown as NonNullable<T>; // writes without .select() return no data
  return res.data as NonNullable<T>;
}

/** Like check(), but requires a row (use after .single()/.maybeSingle()). */
export function row<T>(res: { data: T; error: { message: string } | null }, what = "Item"): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  if (!res.data) throw new Error(`${what} not found.`);
  return res.data as NonNullable<T>;
}
