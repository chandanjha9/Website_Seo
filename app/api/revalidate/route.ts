import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { TAGS } from "@/lib/content/tags";

/**
 * Cache invalidation for content changed OUTSIDE the admin panel (scripts, Supabase dashboard).
 *   POST /api/revalidate   Authorization: Bearer <REVALIDATE_SECRET>   body: {"tags":["settings"]}  (omit → all)
 * Admin actions don't need this — they invalidate their own tags.
 */
const ALL = [TAGS.settings, TAGS.menus, TAGS.social, TAGS.pages, TAGS.blog, TAGS.offers, TAGS.tools];

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { tags?: unknown };
  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === "string" && t.length <= 100).slice(0, 50) : ALL;
  for (const t of tags) revalidateTag(t, { expire: 0 });
  return NextResponse.json({ revalidated: tags });
}
