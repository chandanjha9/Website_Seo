import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, ChevronDown, Minus, Quote, Star } from "lucide-react";
import type {
  CardGridSection, CaseStudiesSection, CtaSection, FaqSection, PricingSection,
  PricingTableSection, ProcessSection, RichTextSection, StatsSection, TestimonialsSection,
  TrustStripSection,
} from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { LinkedText } from "@/components/ui/LinkedText";
import { CtaButton } from "@/components/ui/CtaButton";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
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
      <SectionHeading heading={d} />
      <div data-stagger className="grid gap-6 pt-3 md:grid-cols-2 xl:grid-cols-4">
        {d.plans.map((p) => (
          <article
            key={p.name}
            className={cn(
              "pcard flex h-full flex-col rounded-[var(--radius-card)] border bg-white p-7",
              p.highlighted ? "border-primary bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-primary)_7%,white),white_45%)] shadow-[var(--shadow-card-hover)] ring-1 ring-primary xl:-translate-y-2" : "border-line shadow-[var(--shadow-card)]",
            )}
          >
            {p.badge && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,var(--color-accent),var(--color-accent-hover))] px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-[0_8px_18px_-8px_var(--color-accent)]">{p.badge}</span>
            )}
            <h3 className="truncate text-xl">{p.name}</h3>
            <p className="mt-1 line-clamp-2 min-h-[2.9em] text-sm leading-[1.45] text-muted">{p.description}</p>
            <div className="mt-5">
              <span className="block text-xs font-medium uppercase tracking-wide text-muted">Starts at</span>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-1">
                <span className="whitespace-nowrap font-mono text-[clamp(1.6rem,2.3vw,2rem)] font-medium tracking-tight text-ink">{p.price}</span>
                {p.period && <span className="text-sm text-muted">{p.period}</span>}
              </p>
            </div>
            <ul className="mt-5 flex-1 space-y-2.5 border-t border-line pt-5">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2 text-[0.93rem]">
                  <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" /> {f}
                </li>
              ))}
            </ul>
            <div className="mt-7 grid gap-2">
              <CtaButton cta={{ ...p.cta, variant: p.highlighted ? "primary" : p.cta.variant ?? "outline" }} whatsappHref={ctx.whatsappHref} className="w-full" />
              {p.secondaryCta && <CtaButton cta={{ ...p.secondaryCta, variant: "ghost" }} whatsappHref={ctx.whatsappHref} size="sm" className="w-full" />}
            </div>
          </article>
        ))}
      </div>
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
      <ol data-stagger className="relative grid gap-8 md:grid-cols-2 lg:grid-cols-4">
        {d.steps.map((s, i) => (
          <li key={s.title} className="group relative">
            <span className="relative z-10 grid size-14 place-items-center rounded-2xl bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] font-mono text-xl font-medium text-white shadow-[0_12px_26px_-10px_var(--color-primary)] ring-4 ring-white transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-3">
              {String(i + 1).padStart(2, "0")}
            </span>
            {i < d.steps.length - 1 && <span aria-hidden="true" className="absolute left-16 right-0 top-7 hidden border-t-2 border-dashed border-primary/30 lg:block" />}
            <h3 className="mt-5 text-lg">{s.title}</h3>
            <p className="mt-2 text-[0.94rem] text-muted"><LinkedText text={s.text} /></p>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}

export function TestimonialsBlock({ section }: { section: TestimonialsSection }) {
  const d = section.data;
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
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div data-stagger className="mx-auto max-w-3xl space-y-3">
        {d.items.map((f, i) => (
          <details key={f.question} className="group rounded-2xl border border-line bg-white px-6 transition-all duration-300 hover:border-primary/40 hover:shadow-[var(--shadow-card)] open:border-primary/40 open:shadow-[var(--shadow-card-hover)]" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.question}
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-dark transition-all duration-300 group-open:rotate-180 group-open:bg-primary group-open:text-white"><ChevronDown className="size-4" aria-hidden="true" /></span>
            </summary>
            <p className="pb-5 text-[0.95rem] text-muted"><LinkedText text={f.answer} /></p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}

export function CtaBlock({ section, ctx }: { section: CtaSection; ctx: SectionContext }) {
  const d = section.data;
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
        <div className={cn("grid items-center gap-12 lg:grid-cols-2", d.imagePosition === "left" && "[&>*:first-child]:lg:order-2")}>
          <div>
            <SectionHeading heading={d} align="left" />
            {body}
          </div>
          <Image src={d.image.url} alt={d.image.alt} width={d.image.width ?? 600} height={d.image.height ?? 450} className="h-auto w-full rounded-[var(--radius-card)]" />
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
