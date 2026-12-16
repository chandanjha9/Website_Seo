import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Minus, Plus, Quote, Star } from "lucide-react";
import type {
  CardGridSection, CaseStudiesSection, CtaSection, FaqSection, PricingSection,
  PricingTableSection, ProcessSection, RichTextSection, StatsSection, TestimonialsSection,
  TrustStripSection,
} from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { TestimonialWall } from "./TestimonialWall";
import { TestimonialSocialWall } from "./TestimonialSocialWall";
import { PricingPlans } from "./PricingPlans";
import { ProcessSteps } from "./ProcessSteps";
import { CtaTeamCard, type TeamContact } from "./CtaTeamCard";
import { LinkedText } from "@/components/ui/LinkedText";
import { CtaButton } from "@/components/ui/CtaButton";
import { Icon } from "@/components/ui/Icon";
import { cn, normalizeWhatsappNumber, whatsappLink } from "@/lib/utils";
import { SectionHeading, SectionShell, type SectionContext } from "./shared";

export function StatsBlock({ section }: { section: StatsSection }) {
  const d = section.data;
  return (
    <SectionShell style={{ paddingY: "sm", ...section.style }}>
      <SectionHeading heading={d} />
      <dl data-stagger className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {d.items.map((s) => (
          <div key={s.label} className="pcard flex h-full flex-col justify-center rounded-[var(--radius-card)] border border-line bg-white px-5 py-7 text-center shadow-[var(--shadow-card)]">
            <dt className="sr-only">{s.label}</dt>
            <dd className="font-mono text-[2rem] font-medium leading-none text-primary-dark">{s.value}</dd>
            <dd className="mt-2 text-sm text-muted">{s.label}</dd>
          </div>
        ))}
      </dl>
    </SectionShell>
  );
}

export function TrustStripBlock({ section }: { section: TrustStripSection }) {
  const d = section.data;
  return (
    <SectionShell style={{ paddingY: "sm", ...section.style }}>
      {d.title && <p className="mb-5 text-center text-sm font-medium uppercase tracking-wider text-muted">{d.title}</p>}
      <ul data-stagger className="flex flex-wrap justify-center gap-3">
        {d.items.map((i) => (
          <li key={i} className="rounded-full border border-line bg-white px-5 py-2 text-sm font-medium text-ink shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:text-primary-dark hover:shadow-[0_10px_20px_-12px_var(--color-primary)]">{i}</li>
        ))}
      </ul>
    </SectionShell>
  );
}

export function CardGridBlock({ section }: { section: CardGridSection }) {
  const d = section.data;
  const cols = { 2: "md:grid-cols-2", 3: "md:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[d.columns ?? 3];
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div data-stagger className={cn("grid gap-6", cols)}>
        {d.items.map((item) => (
          <article key={item.title} className="pcard group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-[var(--shadow-card)]">
            {item.icon && (
              <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary-dark ring-1 ring-primary/10 transition-all duration-300 group-hover:-rotate-6 group-hover:bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] group-hover:text-white group-hover:shadow-[0_10px_22px_-10px_var(--color-primary)]">
                <Icon name={item.icon} className="size-6" />
              </span>
            )}
            <h3 className="text-lg">{item.title}</h3>
            <p className="mt-2 flex-1 text-[0.94rem] text-muted"><LinkedText text={item.text} /></p>
            {item.link && (
              <Link href={item.link.url} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:gap-2.5 transition-all">
                {item.link.label}<span className="sr-only"> about {item.title}</span> <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

export function PricingBlock({ section, ctx }: { section: PricingSection; ctx: SectionContext }) {
  const d = section.data;
  return (
    <SectionShell style={section.style}>
      <PricingPlans heading={d} plans={d.plans} yearlyMonthsFree={d.yearlyMonthsFree} compare={d.compare} whatsappHref={ctx.whatsappHref} />
    </SectionShell>
  );
}

export function PricingTableBlock({ section, ctx }: { section: PricingTableSection; ctx: SectionContext }) {
  const d = section.data;
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line shadow-[var(--shadow-card)]">
        <table className="w-full min-w-[640px] border-collapse bg-white text-left text-[0.93rem]">
          <caption className="sr-only">{d.title.replace(/\*/g, "")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[34%] bg-surface p-5 text-sm font-semibold text-muted">Features</th>
              {d.plans.map((p) => (
                <th key={p.name} scope="col" className={cn("p-5 text-center align-top", p.highlighted ? "bg-primary-dark text-white" : "bg-surface")}>
                  <span className={cn("block text-lg font-semibold", p.highlighted ? "text-white" : "text-ink")}>{p.name}</span>
                  <span className="mt-1 block font-mono text-2xl font-medium">
                    {p.price}
                    {p.period && <span className="text-sm font-normal opacity-75">{p.period}</span>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.feature} className="border-t border-line">
                <th scope="row" className="p-4 pl-5 font-medium text-ink">{r.feature}</th>
                {r.values.map((v, i) => (
                  <td key={i} className={cn("p-4 text-center", d.plans[i]?.highlighted && "bg-primary-soft/60")}>
                    {v === true ? (
                      <Check className="mx-auto size-5 text-success" aria-label="Included" />
                    ) : v === false ? (
                      <Minus className="mx-auto size-5 text-line" aria-label="Not included" />
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-line">
              <td />
              {d.plans.map((p) => (
                <td key={p.name} className={cn("p-5 text-center", p.highlighted && "bg-primary-soft/60")}>
                  <CtaButton cta={p.cta} whatsappHref={ctx.whatsappHref} size="sm" />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

export function ProcessBlock({ section }: { section: ProcessSection }) {
  const d = section.data;
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <ProcessSteps steps={d.steps} />
    </SectionShell>
  );
}

export function TestimonialsBlock({ section, ctx }: { section: TestimonialsSection; ctx?: SectionContext }) {
  const d = section.data;
  if (d.layout === "social" && d.items.length > 0) {
    return (
      <SectionShell style={{ background: "surface", ...section.style }} className="overflow-hidden">
        <TestimonialSocialWall data={d} />
      </SectionShell>
    );
  }
  if (d.layout === "wall" && d.items.length > 0) {
    return (
      <SectionShell style={section.style}>
        <TestimonialWall heading={d} items={d.items} cta={d.cta} labels={d.labels} whatsappHref={ctx?.whatsappHref ?? null} />
      </SectionShell>
    );
  }
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div data-stagger className="grid gap-6 md:grid-cols-3">
        {d.items.map((t, i) => (
          <figure key={i} className="pcard flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-[var(--shadow-card)]">
            <Quote className="size-8 text-primary/30" aria-hidden="true" />
            {t.rating && (
              <div className="mt-3 flex gap-0.5" role="img" aria-label={`${t.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, s) => (
                  <Star key={s} className={cn("size-4", s < t.rating! ? "fill-secondary text-secondary" : "text-line")} aria-hidden="true" />
                ))}
              </div>
            )}
            <blockquote className="mt-3 flex-1 text-[0.97rem] leading-relaxed text-ink">“{t.quote}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
              <span className="grid size-11 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] font-semibold text-white ring-4 ring-primary-soft">{t.name.charAt(0)}</span>
              <span>
                <span className="block font-semibold text-ink">{t.name}</span>
                <span className="block text-sm text-muted">{t.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </SectionShell>
  );
}

export function CaseStudiesBlock({ section }: { section: CaseStudiesSection }) {
  const d = section.data;
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div data-stagger className="grid gap-6 lg:grid-cols-3">
        {d.items.map((c) => (
          <article key={c.client} className="pcard flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)] lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:gap-0">
            <div className="relative flex flex-col overflow-hidden bg-dark bg-[radial-gradient(120%_90%_at_100%_0%,color-mix(in_srgb,var(--color-primary)_35%,transparent),transparent_60%)] p-6 text-white">
              <p className="text-xs font-medium uppercase tracking-wider text-primary">{c.industry}</p>
              <h3 className="mt-1 text-lg text-white">{c.client}</h3>
              <p className="mt-auto pt-4 text-xl font-semibold leading-snug text-secondary">{c.result}</p>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-sm"><span className="font-semibold text-ink">Challenge: </span>{c.challenge}</p>
              <dl className="mt-5 grid grid-cols-2 gap-3">
                {c.metrics.map((m) => (
                  <div key={m.label} className="rounded-lg bg-primary-soft p-3">
                    <dt className="text-xs text-muted">{m.label}</dt>
                    <dd className="font-mono text-lg font-medium text-primary-dark">{m.value}</dd>
                  </div>
                ))}
              </dl>
              {c.link && (
                <Link href={c.link.url} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                  {c.link.label}<span className="sr-only"> — {c.client} case study</span> <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

export function FaqBlock({ section }: { section: FaqSection }) {
  const d = section.data;
  const img = d.image?.url ? d.image : null;
  // Clean list: questions separated by hairlines, a + that turns into × when open.
  const list = (
    <div data-stagger className="border-t border-line">
      {d.items.map((f, i) => (
        <details key={f.question} className="faq-item group border-b border-line" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-[1.05rem] text-[0.98rem] font-medium text-ink transition-colors hover:text-primary-dark [&::-webkit-details-marker]:hidden">
            {f.question}
            <Plus className="size-[18px] shrink-0 text-ink transition-transform duration-300 group-open:rotate-45 group-open:text-primary-dark" aria-hidden="true" />
          </summary>
          <p className="faq-answer pb-5 pr-10 text-[0.92rem] leading-relaxed text-muted"><LinkedText text={f.answer} /></p>
        </details>
      ))}
    </div>
  );
  if (!img) {
    return (
      <SectionShell style={section.style}>
        <SectionHeading heading={d} />
        <div className="mx-auto max-w-3xl">{list}</div>
      </SectionShell>
    );
  }
  return (
    <SectionShell style={section.style}>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:gap-16">
        <div data-reveal className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-primary-soft shadow-[var(--shadow-card-hover)] max-lg:aspect-[16/10] lg:sticky lg:top-24">
          <Image src={img.url} alt={img.alt || ""} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
        </div>
        <div className="min-w-0">
          <SectionHeading heading={d} align="left" className="mb-8 md:mb-10" />
          {list}
        </div>
      </div>
    </SectionShell>
  );
}

export function CtaBlock({ section, ctx }: { section: CtaSection; ctx: SectionContext }) {
  const d = section.data;
  if (d.layout === "team" && (d.team?.length ?? 0) > 0) {
    const wa = ctx.settings.whatsapp;
    const contacts: TeamContact[] = d.team!.filter((m) => m.name).map((m) => {
      const message = (m.message || "Hi {name}, I'd like to discuss SEO for my business.").replace(/{name}/g, m.name);
      const own = m.whatsapp ? normalizeWhatsappNumber(m.whatsapp) : null;
      const href = own && wa.enabled ? `https://wa.me/${own}?text=${encodeURIComponent(message)}` : whatsappLink(wa, { message });
      return { name: m.name, role: m.role, photo: m.photo ?? null, replyTime: m.replyTime, href };
    });
    return (
      <SectionShell style={{ background: "surface", ...section.style }}>
        <CtaTeamCard data={d} contacts={contacts} />
      </SectionShell>
    );
  }
  return (
    <SectionShell style={{ paddingY: "md", ...section.style }} className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-40 size-[30rem] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--color-primary)_55%,transparent),transparent_65%)] opacity-60 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 right-0 size-[32rem] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--color-accent)_35%,transparent),transparent_65%)] opacity-50 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.07)_1px,transparent_0)] [background-size:22px_22px]" />
      <div data-reveal className="relative mx-auto max-w-3xl text-center">
        <h2 className="text-[clamp(1.7rem,3.2vw,2.4rem)]"><Accent text={d.title} /></h2>
        {d.text && <p className="mt-4 text-[1.05rem] opacity-90"><LinkedText text={d.text} /></p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {d.ctas.map((c) => <CtaButton key={c.label} cta={c} whatsappHref={ctx.whatsappHref} size="lg" />)}
        </div>
      </div>
    </SectionShell>
  );
}

/** Rich text is admin-authored; it is sanitised on save (Phase 4/5) before reaching the DB. */
export function RichTextBlock({ section }: { section: RichTextSection }) {
  const d = section.data;
  const body = <div className="prose-cms text-[1rem]" dangerouslySetInnerHTML={{ __html: d.html }} />;
  return (
    <SectionShell style={section.style}>
      {d.image ? (
        <div className={cn("grid items-start gap-12 lg:grid-cols-2", d.imagePosition === "left" && "[&>*:first-child]:lg:order-2")}>
          <div>
            <SectionHeading heading={d} align="left" />
            {body}
          </div>
          <Image src={d.image.url} alt={d.image.alt} width={d.image.width ?? 600} height={d.image.height ?? 450} className="h-auto w-full rounded-[var(--radius-card)] lg:sticky lg:top-24" />
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">
          <SectionHeading heading={d} align="left" />
          {body}
        </div>
      )}
    </SectionShell>
  );
}
