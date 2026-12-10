import { NextResponse, type NextRequest } from "next/server";
import { getStaff } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";

const SCOPES: Record<string, string[]> = {
  content: ["website_settings", "navigation_menus", "social_links", "pages", "page_sections", "blog_categories", "blog_tags", "blogs", "blog_post_tags", "offers", "redirects", "seo_tools", "media_assets"],
  crm: ["inquiries", "inquiry_notes", "clients"],
};

/** JSON export of website content and/or CRM data. Requires backup.manage; RLS applies as the signed-in user. */
export async function GET(request: NextRequest) {
  const staff = await getStaff();
  if (!staff) return new NextResponse("Unauthorized", { status: 401 });
  if (!staff.permissions.has("backup.manage")) return new NextResponse("Forbidden", { status: 403 });
  const scope = request.nextUrl.searchParams.get("scope") ?? "content";
  const tables = scope === "all" ? [...SCOPES.content, ...SCOPES.crm] : SCOPES[scope];
  if (!tables) return new NextResponse("Unknown scope", { status: 400 });
  const db = await serverClient();
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), exported_by: staff.email, scope };
  for (const t of tables) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(t).select("*").range(from, from + 999);
      if (error) return new NextResponse(`Export failed on ${t}: ${error.message}`, { status: 500 });
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    out[t] = rows;
  }
  await db.from("activity_logs").insert({ actor_id: staff.id, action: "export", entity_type: "backup", summary: `scope: ${scope}` });
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="backup-${scope}-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
