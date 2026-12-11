"use client";

import { useActionState, useEffect, useRef } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";
import { cn } from "@/lib/utils";

const initial: InquiryState = { status: "idle" };

/**
 * Inquiry form (no login). Variants:
 *  - "contact": name, email, phone, website, service, message (message required)
 *  - "project": first name, email*, phone*, website (prefillable), looking for*, challenges (optional)
 */
export function ContactForm({
  services,
  sourcePage,
  variant = "contact",
  defaultWebsite = "",
  submitLabel,
  dark = false,
  idPrefix = "f",
}: {
  services: string[];
  sourcePage: string;
  variant?: "contact" | "project";
  defaultWebsite?: string;
  submitLabel?: string;
  dark?: boolean;
  /** Prefix for element ids, so two forms can share a page. */
  idPrefix?: string;
}) {
  const [state, action, pending] = useActionState(submitInquiry, initial);
  // Set after mount, so the server can tell bots (instant submit) from people.
  const startedRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
  }, []);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center py-10 text-center" role="status">
        <CheckCircle2 className="size-14 text-success" aria-hidden="true" />
        <h3 className="mt-4 text-2xl">Thank you!</h3>
        <p className="mt-2 max-w-sm text-muted">Your inquiry has been received. Our team will get back to you within 1 business day.</p>
        <p className="mt-3 font-mono text-sm text-ink">Reference: {state.id}</p>
      </div>
    );
  }

  const project = variant === "project";
  const err = (f: string) => (state.status === "error" ? state.fieldErrors?.[f]?.[0] : undefined);
  const val = (f: string) => (state.status === "error" ? state.values?.[f] : undefined);
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`${idPrefix}-${name}`} className="label">{label}</label>
      <input id={`${idPrefix}-${name}`} name={name} className="input" defaultValue={val(name)} aria-invalid={!!err(name)} aria-describedby={err(name) ? `${idPrefix}-e-${name}` : undefined} {...props} />
      {err(name) && <p id={`${idPrefix}-e-${name}`} className="mt-1 text-xs text-red-600">{err(name)}</p>}
    </div>
  );

  return (
    <form action={action} noValidate className={cn("grid gap-5", dark && "text-ink")}>
      <input type="hidden" name="sourcePage" value={sourcePage} />
      <input type="hidden" name="variant" value={variant} />
      <input ref={startedRef} type="hidden" name="form_started_at" defaultValue="" />
      {/* Spam trap: display:none so browsers/password managers never autofill it; only bots fill it. */}
      <div style={{ display: "none" }} aria-hidden="true">
        <label htmlFor={`${idPrefix}-hp`}>Leave this field empty</label>
        <input id={`${idPrefix}-hp`} name="hp_extra_info" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", project ? "First name *" : "Full name *", { autoComplete: project ? "given-name" : "name", required: true })}
        {field("email", "Email *", { type: "email", autoComplete: "email", required: true })}
        {field("phone", project ? "Phone number *" : "Phone", { type: "tel", autoComplete: "tel", required: project })}
        {field("website", "Website URL", { placeholder: "example.com", inputMode: "url", defaultValue: val("website") ?? defaultWebsite })}
      </div>
      <div>
        <label htmlFor={`${idPrefix}-service`} className="label">{project ? "Looking for *" : "Service you're interested in"}</label>
        <select key={val("service") ?? "init"} id={`${idPrefix}-service`} name="service" className="input" defaultValue={val("service") ?? ""} required={project} aria-invalid={!!err("service")}>
          <option value="">Please select</option>
          {services.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {err("service") && <p className="mt-1 text-xs text-red-600">{err("service")}</p>}
      </div>
      <div>
        <label htmlFor={`${idPrefix}-message`} className="label">{project ? "What are your business challenges?" : "Message *"}</label>
        <textarea id={`${idPrefix}-message`} name="message" defaultValue={val("message")} rows={project ? 4 : 5} className="input" required={!project} aria-invalid={!!err("message")} placeholder={project ? "e.g. low traffic, few leads, not showing on Google Maps…" : "Tell us about your business and goals"} />
        {err("message") && <p className="mt-1 text-xs text-red-600">{err("message")}</p>}
      </div>
      {state.status === "error" && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{state.message}</p>}
      <button type="submit" disabled={pending} className={cn("btn-fx inline-flex items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,var(--color-accent),var(--color-accent-hover))] px-6 py-3.5 font-semibold text-white shadow-[0_10px_24px_-10px_var(--color-accent)] disabled:opacity-60", project && "sm:w-fit sm:px-10")}>
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5" aria-hidden="true" />}
        {pending ? "Sending…" : submitLabel ?? (project ? "Submit" : "Send Inquiry")}
      </button>
      <p className="text-xs text-muted">No account needed. We&apos;ll only use your details to respond to this inquiry.</p>
    </form>
  );
}
