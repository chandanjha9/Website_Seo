"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { ensureMessage, inquirySchema, projectInquirySchema } from "@/lib/inquiries/schema";
import { RateLimitError, saveInquiry } from "@/lib/inquiries/store";
import { processOutbox } from "@/lib/notifications/telegram";

export type InquiryState =
  | { status: "idle" }
  | { status: "success"; id: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]>; values?: Record<string, string> };

const MIN_FILL_MS = 2000; // humans can't fill and submit a form faster than this

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const variant = formData.get("variant") === "project" ? "project" : "contact";
  // Echo what the visitor typed back on errors (React resets forms after an action).
  const values = Object.fromEntries(["name", "email", "phone", "website", "service", "message"].map((k) => [k, String(formData.get(k) ?? "").slice(0, 5000)]));
  const schema = variant === "project" ? projectInquirySchema : inquirySchema;
  const parsed = schema.safeParse({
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
      values,
    };
  }

  // Spam signals. Suspected spam is still saved (status "rejected", visible in the admin) — never dropped.
  const trap = String(formData.get("hp_extra_info") ?? "").trim();
  const startedAt = Number(formData.get("form_started_at") ?? 0);
  const spamReason = trap ? "hidden field filled" : startedAt && Date.now() - startedAt < MIN_FILL_MS ? "submitted too fast" : null;

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  try {
    const saved = await saveInquiry({ ...parsed.data, message: ensureMessage(parsed.data.message) }, { ip, userAgent: h.get("user-agent") ?? "", spamReason });
    if (spamReason) console.warn(`[inquiry] #${saved.number} auto-flagged as spam (${spamReason})`);
    else after(() => processOutbox(10).catch((e) => console.error("[telegram] outbox processing failed", e)));
    return { status: "success", id: `INQ-${saved.number}` };
  } catch (err) {
    if (err instanceof RateLimitError) {
      return { status: "error", message: "You've sent several messages recently. Please wait a few minutes or contact us on WhatsApp.", values };
    }
    console.error("Inquiry save failed", err);
    return { status: "error", message: "We couldn't send your message right now. Please try again or contact us on WhatsApp.", values };
  }
}
