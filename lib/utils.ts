import { clsx, type ClassValue } from "clsx";
import type { WebsiteSettings } from "./content/types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Fills an admin-editable text template: fillText("{n} reviews", { n: 12 }) → "12 reviews". Empty template → fallback. */
export function fillText(template: string | undefined, vars: Record<string, string | number>, fallback: string) {
  const t = template?.trim() ? template : fallback;
  return t.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Validates a WhatsApp number: digits only, 8–15 long (E.164 without +). */
export function normalizeWhatsappNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

/** Builds a properly encoded wa.me link, honouring per-page overrides. */
export function whatsappLink(
  wa: WebsiteSettings["whatsapp"],
  opts: { path?: string; message?: string } = {},
): string | null {
  if (!wa.enabled) return null;
  const override = opts.path
    ? wa.pageOverrides.find((o) => o.path === opts.path)
    : undefined;
  const number = normalizeWhatsappNumber(override?.number ?? wa.number);
  if (!number) return null;
  const text = opts.message ?? override?.message ?? wa.defaultMessage;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function isExternal(url: string) {
  return /^https?:\/\//i.test(url);
}

export function absoluteUrl(siteUrl: string, path: string) {
  return new URL(path, siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`).toString();
}

/** Escapes text for safe interpolation into HTML. */
export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
