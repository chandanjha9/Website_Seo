"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";

const initial: InquiryState = { status: "idle" };

export function ContactForm({ services, sourcePage }: { services: string[]; sourcePage: string }) {
  const [state, action, pending] = useActionState(submitInquiry, initial);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center py-10 text-center" role="status">
        <CheckCircle2 className="size-14 text-success" aria-hidden="true" />
        <h3 className="mt-4 text-2xl">Thank you!</h3>
        <p className="mt-2 max-w-sm text-muted">Your inquiry has been received. Our team will get back to you within 1 business day.</p>
        {state.id !== "ok" && <p className="mt-3 font-mono text-sm text-ink">Reference: {state.id}</p>}
      </div>
    );
  }

  const err = (f: string) => (state.status === "error" ? state.fieldErrors?.[f]?.[0] : undefined);
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`f-${name}`} className="label">{label}</label>
      <input id={`f-${name}`} name={name} className="input" aria-invalid={!!err(name)} aria-describedby={err(name) ? `e-${name}` : undefined} {...props} />
      {err(name) && <p id={`e-${name}`} className="mt-1 text-xs text-red-600">{err(name)}</p>}
    </div>
  );

  return (
    <form action={action} noValidate className="grid gap-5">
      <input type="hidden" name="sourcePage" value={sourcePage} />
      {/* Honeypot (hidden from users and assistive tech) */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Company URL<input name="company_url" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Full name *", { autoComplete: "name", required: true })}
        {field("email", "Email *", { type: "email", autoComplete: "email", required: true })}
        {field("phone", "Phone", { type: "tel", autoComplete: "tel" })}
        {field("website", "Website", { placeholder: "example.com", inputMode: "url" })}
      </div>
      <div>
        <label htmlFor="f-service" className="label">Service you&apos;re interested in</label>
        <select id="f-service" name="service" className="input" defaultValue="">
          <option value="">Select a service</option>
          {services.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-message" className="label">Message *</label>
        <textarea id="f-message" name="message" rows={5} className="input" required aria-invalid={!!err("message")} placeholder="Tell us about your business and goals" />
        {err("message") && <p className="mt-1 text-xs text-red-600">{err("message")}</p>}
      </div>
      {state.status === "error" && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{state.message}</p>}
      <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3.5 font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60">
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5" aria-hidden="true" />}
        {pending ? "Sending…" : "Send Inquiry"}
      </button>
      <p className="text-xs text-muted">No account needed. We&apos;ll only use your details to respond to this inquiry.</p>
    </form>
  );
}
