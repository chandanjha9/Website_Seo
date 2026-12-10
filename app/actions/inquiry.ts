"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { processOutbox } from "@/lib/notifications/telegram";
import { z } from "zod";
import { inquirySchema } from "@/lib/inquiries/schema";
import { RateLimitError, saveInquiry } from "@/lib/inquiries/store";

export type InquiryState =
  | { status: "idle" }
  | { status: "success"; id: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]> };

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  // Honeypot: bots fill hidden fields; silently accept without storing.
  if (String(formData.get("company_url") ?? "") !== "") {
    return { status: "success", id: "ok" };
  }
  const parsed = inquirySchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    website: formData.get("website") ?? "",
    service: formData.get("service") ?? "",
    message: formData.get("message") ?? "",
    sourcePage: formData.get("sourcePage") ?? undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  try {
    const saved = await saveInquiry(parsed.data, { ip, userAgent: h.get("user-agent") ?? "" });
    // Send the Telegram alert after the response, so the visitor never waits on Telegram.
    // If it fails, the outbox row stays queued for retry (cron / admin "Retry").
    after(() => processOutbox(10).catch((e) => console.error("[telegram] outbox processing failed", e)));
    return { status: "success", id: `INQ-${saved.number}` };
  } catch (err) {
    if (err instanceof RateLimitError) {
      return { status: "error", message: "You've sent several messages recently. Please wait a few minutes or contact us on WhatsApp." };
    }
    console.error("Inquiry save failed", err);
    return { status: "error", message: "We couldn't send your message right now. Please try again or contact us on WhatsApp." };
  }
}
