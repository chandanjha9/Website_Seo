import "server-only";
import { createHash } from "node:crypto";
import { adminClient } from "@/lib/supabase/admin";
import type { InquiryInput } from "./schema";

/**
 * Public inquiry insert. The inquiries table has no anon RLS policy, so the insert runs
 * server-side with the service role after validation + rate limiting. A DB trigger enqueues
 * the Telegram notification in the same transaction (inquiry is never lost).
 * Suspected spam is STORED with status "rejected" (never silently dropped) and sends no alert.
 */
export function hashIp(ip: string) {
  const salt = process.env.REVALIDATE_SECRET ?? "rankvista";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export class RateLimitError extends Error {}

export async function saveInquiry(input: InquiryInput, meta: { ip: string; userAgent: string; spamReason?: string | null }) {
  const db = adminClient();
  const ipHash = hashIp(meta.ip);
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await db.from("inquiries").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
  if ((count ?? 0) >= 5) throw new RateLimitError("Too many submissions");

  const { data, error } = await db
    .from("inquiries")
    .insert({
      name: input.name,
      email: input.email,
      phone: input.phone || null,
      website: input.website || null,
      service: input.service || null,
      message: input.message,
      source_page: input.sourcePage ?? null,
      ip_hash: ipHash,
      user_agent: meta.userAgent.slice(0, 300),
      status: meta.spamReason ? "rejected" : "new",
      spam_reason: meta.spamReason ?? null,
    })
    .select("id, number")
    .single();
  if (error) throw new Error(error.message);
  return data as { id: string; number: number };
}
