import { safeSearch } from "@/lib/admin/search";
import { INQUIRY_STATUSES } from "@/lib/inquiries/schema";

/** Shared by the list page and the CSV export so both apply identical filters. */
export function parseInquiryFilters(sp: Record<string, string | string[] | undefined>) {
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const date = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(str(k)) ? str(k) : "");
  return {
    q: safeSearch(sp.q),
    status: (INQUIRY_STATUSES as readonly string[]).includes(str("status")) ? str("status") : "",
    from: date("from"),
    to: date("to"),
    page: Math.max(1, Number(str("page")) || 1),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyInquiryFilters<Q extends { or: any; eq: any; gte: any; lt: any }>(query: Q, f: ReturnType<typeof parseInquiryFilters>): Q {
  let q = query;
  if (f.q) q = q.or(`name.ilike.%${f.q}%,email.ilike.%${f.q}%,phone.ilike.%${f.q}%,message.ilike.%${f.q}%`);
  if (f.status) q = q.eq("status", f.status);
  if (f.from) q = q.gte("created_at", `${f.from}T00:00:00+05:30`);
  if (f.to) q = q.lt("created_at", new Date(new Date(`${f.to}T00:00:00+05:30`).getTime() + 86400_000).toISOString());
  return q;
}
