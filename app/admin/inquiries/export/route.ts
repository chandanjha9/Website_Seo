import { NextResponse, type NextRequest } from "next/server";
import { getStaff } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { applyInquiryFilters, parseInquiryFilters } from "../filters";

/** CSV export of inquiries (same filters as the list). Requires inquiries.export. */
export async function GET(request: NextRequest) {
  const staff = await getStaff();
  if (!staff) return new NextResponse("Unauthorized", { status: 401 });
  if (!staff.permissions.has("inquiries.export")) return new NextResponse("Forbidden", { status: 403 });
  const f = parseInquiryFilters(Object.fromEntries(request.nextUrl.searchParams));
  const db = await serverClient();
  const { data, error } = await applyInquiryFilters(db.from("inquiries").select("number, created_at, name, email, phone, website, service, status, source_page, message"), f)
    .order("created_at", { ascending: false })
    .limit(10000);
  if (error) return new NextResponse(error.message, { status: 500 });
  const cols = ["number", "created_at", "name", "email", "phone", "website", "service", "status", "source_page", "message"] as const;
  // Escape quotes and neutralise spreadsheet formulas (CSV injection).
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [cols.join(","), ...(data ?? []).map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new NextResponse("\uFEFF" + csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="inquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
