import { Suspense } from "react";
import { Mail, MessageCircle, Phone, Quote } from "lucide-react";
import type { ProjectFormSection as T } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { ContactForm } from "@/components/forms/ContactForm";
import { PrefilledProjectForm } from "./PrefilledProjectForm";
import { SectionShell, type SectionContext } from "./shared";

/** "Let's discuss your project" — detailed lead form, contact card, next steps and a quote. */
export function ProjectFormBlock({ section, ctx }: { section: T; ctx: SectionContext }) {
  const d = section.data;
  const c = ctx.settings.contact;
  const contactItems = [
    ...(d.showContactDetails !== false
      ? [
          { label: "Email us", value: c.email, href: `mailto:${c.email}`, icon: Mail },
          { label: "Call us", value: c.phone, href: `tel:${c.phone.replace(/\s/g, "")}`, icon: Phone },
          ...(ctx.whatsappHref ? [{ label: "WhatsApp", value: "Chat with us instantly", href: ctx.whatsappHref, icon: MessageCircle }] : []),
        ]
      : []),
    ...(d.sideItems ?? []).map((i) => ({ ...i, icon: null })),
  ];
  const formProps = { services: d.services, sourcePage: ctx.pathname, variant: "project" as const, submitLabel: d.submitLabel || "Submit" };

  return (
    <SectionShell style={{ background: "primary", ...section.style }}>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-[var(--radius-card)] bg-white p-6 text-body shadow-[var(--shadow-card-hover)] md:p-8">
          <h2 className="mb-6 text-center text-[clamp(1.6rem,3vw,2.1rem)] !text-ink"><Accent text={d.title || "Let's Discuss Your *Project*"} /></h2>
          {d.subtitle && <p className="-mt-3 mb-6 text-center text-muted">{d.subtitle}</p>}
          {/* The website from the hero box (?website=) is read on the client, behind Suspense. */}
          <Suspense fallback={<ContactForm {...formProps} />}>
            <PrefilledProjectForm {...formProps} />
          </Suspense>
        </div>
        <aside className="flex flex-col gap-6">
          {contactItems.length > 0 && (
            <div className="rounded-[var(--radius-card)] bg-white p-6 text-body shadow-[var(--shadow-card-hover)]">
              <h3 className="text-xl !text-ink">{d.sideTitle || "Hate filling out forms?"}</h3>
              <span className="mt-2 block h-0.5 w-full bg-accent/80" aria-hidden="true" />
              <ul className="mt-5 space-y-5">
                {contactItems.map((i) => (
                  <li key={i.label + i.value}>
                    <p className="font-semibold text-ink">{i.label}</p>
                    {i.href ? (
                      <a href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1.5 break-all text-sm text-body hover:text-primary-dark">
                        {i.icon && <i.icon className="size-4 text-primary" aria-hidden="true" />} {i.value}
                      </a>
                    ) : (
                      <p className="mt-0.5 text-sm">{i.value}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {(d.steps?.length || d.quote?.text) && (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          {d.steps && d.steps.length > 0 && (
            <div>
              <h3 className="text-xl !text-white">{d.stepsTitle || "What happens next?"}</h3>
              <ol className="relative mt-5 space-y-5 border-l-2 border-white/25 pl-6">
                {d.steps.map((s, i) => (
                  <li key={i} className="relative text-[0.95rem] text-white/85">
                    <span className="absolute -left-[35px] grid size-6 place-items-center rounded-full bg-white text-xs font-bold text-primary-dark">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {d.quote?.text && (
            <figure className="self-end rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card-hover)]">
              <Quote className="size-6 text-primary/40" aria-hidden="true" />
              <blockquote className="mt-2 italic text-primary-dark">“{d.quote.text}”</blockquote>
              <figcaption className="mt-3 text-sm">
                <span className="font-semibold text-ink">{d.quote.author}</span>
                {d.quote.role && <span className="block text-muted">{d.quote.role}</span>}
              </figcaption>
            </figure>
          )}
        </div>
      )}
    </SectionShell>
  );
}
