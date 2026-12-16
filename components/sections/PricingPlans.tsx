"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import type { Heading, PricingCompareGroup, PricingPlan } from "@/lib/content/types";
import { CtaButton } from "@/components/ui/CtaButton";
import { SectionHeading } from "./shared";
import { cn } from "@/lib/utils";

const inr = (n: number) => n.toLocaleString("en-IN");

/** "₹24,999" → { currency: "₹", amount: 24999 }; null when the price isn't a plain number ("Custom"). */
function parsePrice(price: string) {
  const m = price.trim().match(/^([^\d]*)([\d,]+)$/);
  return m ? { currency: m[1], amount: Number(m[2].replace(/,/g, "")) } : null;
}

/**
 * Pricing cards with a Monthly / Yearly toggle (yearly = pay 12 − N months), odometer prices,
 * and an expandable "Compare every feature" table. On phones the cards are a scroll-snap row
 * that opens centred on the highlighted plan, and the table shows one plan at a time.
 */
export function PricingPlans({
  heading,
  plans,
  yearlyMonthsFree = 0,
  compare = [],
  whatsappHref,
}: {
  heading: Heading;
  plans: PricingPlan[];
  yearlyMonthsFree?: number;
  compare?: PricingCompareGroup[];
  whatsappHref: string | null;
}) {
  const [yearly, setYearly] = useState(false);
  const [open, setOpen] = useState(false);
  const [mobilePlan, setMobilePlan] = useState(Math.max(0, plans.findIndex((p) => p.highlighted)));
  const rowRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const free = yearlyMonthsFree > 0 && yearlyMonthsFree < 12 ? yearlyMonthsFree : 0;
  const hasCompare = compare.some((g) => g.rows.length > 0);

  // Phones: start the card row centred on the highlighted plan (without scrolling the page).
  useEffect(() => {
    const row = rowRef.current;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    const card = row.querySelector<HTMLElement>("[data-highlighted='true']");
    if (card) row.scrollLeft = card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2;
  }, []);

  // Escape closes the comparison table and returns focus to its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <SectionHeading heading={heading} className="mb-8 md:mb-10" />

      {free > 0 && (
        <div className="mb-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-3" data-reveal>
          <div role="group" aria-label="Billing period" className="price-toggle relative grid grid-cols-2 rounded-full border border-line bg-white p-1 shadow-[var(--shadow-card)]">
            <span aria-hidden="true" className={cn("price-toggle-knob absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-primary-dark shadow-[0_8px_18px_-8px_var(--color-primary-dark)]", yearly && "translate-x-full")} />
            {(["Monthly", "Yearly"] as const).map((label) => {
              const on = (label === "Yearly") === yearly;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setYearly(label === "Yearly")}
                  className={cn("relative z-10 rounded-full px-6 py-2 text-sm font-semibold transition-colors duration-300", on ? "text-white" : "text-ink hover:text-primary-dark")}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-accent">
            <svg aria-hidden="true" viewBox="0 0 60 30" className="h-6 w-12 -scale-x-100 text-accent" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 22c10-14 28-19 46-10" />
              <path d="M41 5.5l8.5 6.3-9.6 4" />
            </svg>
            {free === 1 ? "One month" : `${["", "", "Two", "Three", "Four", "Five", "Six"][free] ?? free} months`} free on yearly
          </span>
        </div>
      )}

      <div
        ref={rowRef}
        data-stagger
        className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-5 pt-4 [scrollbar-width:none] md:mx-0 md:grid md:snap-none md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {plans.map((p) => (
          <PlanCard key={p.name} plan={p} yearly={yearly && free > 0} free={free} whatsappHref={whatsappHref} />
        ))}
      </div>

      {hasCompare && (
        <div className="mt-8">
          <div className="text-center">
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls={`${uid}-compare`}
              onClick={() => setOpen((o) => !o)}
              className="btn-fx inline-flex items-center gap-2 rounded-xl border border-primary-dark/25 bg-white px-6 py-3 text-sm font-semibold text-primary-dark shadow-[var(--shadow-card)] hover:border-primary-dark"
            >
              {open ? "Hide feature comparison" : "Compare every feature"}
              <ChevronDown className={cn("size-4 transition-transform duration-300", open && "rotate-180")} aria-hidden="true" />
            </button>
          </div>
          <div id={`${uid}-compare`} className={cn("compare-expander", open && "is-open")} inert={!open}>
            <div className="min-h-0 overflow-hidden">
              <CompareTable plans={plans} compare={compare} mobilePlan={mobilePlan} setMobilePlan={setMobilePlan} yearly={yearly && free > 0} free={free} whatsappHref={whatsappHref} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function PlanCard({ plan: p, yearly, free, whatsappHref }: { plan: PricingPlan; yearly: boolean; free: number; whatsappHref: string | null }) {
  const parsed = parsePrice(p.price);
  const monthly = parsed?.amount ?? 0;
  const perMonth = parsed ? (yearly ? Math.round((monthly * (12 - free)) / 12) : monthly) : 0;
  const priceText = parsed ? `${parsed.currency}${inr(perMonth)}` : p.price;
  const dark = Boolean(p.highlighted);
  const note = !parsed || free === 0
    ? "Billed monthly · cancel anytime"
    : yearly
      ? `${parsed.currency}${inr(monthly * (12 - free))} billed yearly, you save ${parsed.currency}${inr(monthly * free)}`
      : `Billed monthly · or save ${parsed.currency}${inr(monthly * free)} yearly`;

  return (
    <article
      data-highlighted={dark}
      className={cn(
        "pcard relative flex w-[84%] max-w-[340px] shrink-0 snap-center flex-col rounded-[var(--radius-card)] border p-5 md:w-auto md:p-6 md:max-w-none",
        dark
          ? "border-primary-dark bg-primary-dark bg-[radial-gradient(120%_70%_at_100%_0%,color-mix(in_srgb,var(--color-primary)_45%,transparent),transparent_60%)] text-white/85 shadow-[0_30px_60px_-25px_var(--color-primary-dark)] xl:-translate-y-1.5"
          : "border-line bg-white shadow-[var(--shadow-card)]",
      )}
    >
      {p.badge && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,var(--color-accent),var(--color-accent-hover))] px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-[0_8px_18px_-8px_var(--color-accent)]">{p.badge}</span>
      )}
      <h3 className={cn("truncate text-lg", dark && "text-white")}>{p.name}</h3>
      <p className={cn("mt-0.5 line-clamp-1 text-[0.82rem] leading-snug", dark ? "text-white/70" : "text-muted")}>{p.description}</p>

      <div className="mt-3.5">
        <span className={cn("block text-xs font-medium uppercase tracking-wide", dark ? "text-white/60" : "text-muted")}>Starts at</span>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          <span className="sr-only" aria-live="polite">{`${p.name}: ${priceText}${p.period ?? ""}`}</span>
          <Odometer text={priceText} className={cn("font-serif text-[clamp(2.4rem,8vw,3rem)] leading-none tracking-tight xl:text-[2.75rem]", dark ? "text-white" : "text-ink")} />
          {p.period && <span aria-hidden="true" className={cn("text-sm", dark ? "text-white/60" : "text-muted")}>{p.period}</span>}
        </p>
        <p className={cn("mt-1.5 min-h-[2.5em] text-[0.74rem] leading-snug", dark ? "text-secondary" : "text-primary-dark")}>{note}</p>
      </div>

      <ul className={cn("mt-3 flex-1 space-y-1.5 border-t pt-3.5", dark ? "border-white/15" : "border-line")}>
        {p.features.map((f) => (
          <li key={f} className="flex gap-2 text-[0.86rem] leading-snug">
            <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full", dark ? "bg-white/15 text-secondary" : "bg-primary-soft text-primary-dark")}>
              <Check className="size-3" aria-hidden="true" />
            </span>
            <span className={dark ? "text-white/90" : undefined}>{f}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center gap-2">
        <CtaButton cta={{ ...p.cta, variant: dark ? "primary" : p.cta.variant ?? "outline" }} whatsappHref={whatsappHref} size="sm" className="flex-1" />
        {p.secondaryCta && (
          <CtaButton cta={{ ...p.secondaryCta, variant: "ghost" }} whatsappHref={whatsappHref} size="sm" className={cn("shrink-0 !px-2.5", dark && "!text-white hover:!text-secondary")} />
        )}
      </div>
    </article>
  );
}

/** Each digit is a 0–9 column that rolls to its value; other characters (₹ , .) are static. */
function Odometer({ text, className }: { text: string; className?: string }) {
  const chars = text.split("");
  return (
    <span aria-hidden="true" className={cn("odometer inline-flex", className)}>
      {chars.map((c, i) => {
        // Key from the right so a column keeps its identity when the number of digits changes.
        const key = chars.length - i;
        if (!/\d/.test(c)) return <span key={`s${key}${c}`}>{c}</span>;
        const d = Number(c);
        return (
          <span key={`d${key}`} className="odometer-digit">
            <span className="odometer-strip" style={{ transform: `translateY(${-d * 10}%)` }}>
              {Array.from({ length: 10 }, (_, n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * "Compare features" table (Calendly-style, monochrome): serif heading, one column per plan with its
 * name, current price and button in the header row (sticky while scrolling the table), grouped feature
 * rows on a warm off-white panel with hairline rules. Phones show one plan at a time.
 */
function CompareTable({
  plans, compare, mobilePlan, setMobilePlan, yearly, free, whatsappHref,
}: { plans: PricingPlan[]; compare: PricingCompareGroup[]; mobilePlan: number; setMobilePlan: (i: number) => void; yearly: boolean; free: number; whatsappHref: string | null }) {
  const hi = plans.findIndex((p) => p.highlighted);
  const cell = (v: string | undefined) => {
    const t = (v ?? "").trim();
    if (/^(yes|✓|true)$/i.test(t)) return <Check className="mx-auto size-5 text-ink" strokeWidth={2.25} aria-label="Included" />;
    if (!t || /^(no|–|-|false)$/i.test(t)) return <Minus className="mx-auto size-4 text-[#b9bab9]" aria-label="Not included" />;
    return <span className="text-sm font-medium text-ink">{t}</span>;
  };
  const priceOf = (p: PricingPlan) => {
    const parsed = parsePrice(p.price);
    if (!parsed) return p.price;
    const v = yearly && free > 0 ? Math.round((parsed.amount * (12 - free)) / 12) : parsed.amount;
    return `${parsed.currency}${inr(v)}`;
  };
  const hide = (i: number) => i !== mobilePlan && "max-md:hidden";
  return (
    <div className="mt-8 rounded-[28px] border border-[#d7d8d7] bg-[#fcfaf8] px-4 pb-6 pt-10 sm:px-8 md:pb-10 md:pt-14">
      <h3 className="text-center font-serif text-[clamp(2.1rem,4.5vw,3.25rem)] font-normal leading-none tracking-[-0.01em] text-ink">Compare features</h3>
      <p className="mx-auto mt-3 max-w-xl text-center text-[0.95rem] text-muted">Everything included in each plan, side by side.</p>

      {/* Phones: pick one plan to compare */}
      <div role="group" aria-label="Plan to show" className="mx-auto mt-7 grid max-w-md gap-1 rounded-full border border-[#d7d8d7] bg-white p-1 md:hidden" style={{ gridTemplateColumns: `repeat(${plans.length}, minmax(0, 1fr))` }}>
        {plans.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={mobilePlan === i}
            onClick={() => setMobilePlan(i)}
            className={cn("truncate rounded-full px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink", mobilePlan === i ? "bg-ink text-white" : "text-ink hover:bg-[#f1efec]")}
          >
            {p.name}
          </button>
        ))}
      </div>

      <table className="mt-8 w-full border-collapse text-left text-[0.93rem] md:mt-12">
        <caption className="sr-only">Feature comparison of all plans</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky top-[72px] z-10 w-[34%] border-b border-[#d7d8d7] bg-[#fcfaf8] pb-5 pr-4 align-bottom text-sm font-medium text-muted">
              <span className="sr-only">Feature</span>
            </th>
            {plans.map((p, i) => (
              <th key={p.name} scope="col" className={cn("sticky top-[72px] z-10 border-b border-[#d7d8d7] bg-[#fcfaf8] px-2 pb-5 pt-3 text-center align-bottom md:px-3", hide(i))}>
                <span className="block font-serif text-[1.35rem] font-normal leading-tight text-ink md:text-[1.5rem]">{p.name}</span>
                <span className="mt-1 block text-xs font-normal text-muted">
                  <span className="font-semibold text-ink">{priceOf(p)}</span>{p.period ?? ""}
                </span>
                <span className="mt-3 block">
                  <CtaButton
                    cta={{ ...p.cta, label: i === hi ? "Get started" : p.cta.label, variant: "outline" }}
                    whatsappHref={whatsappHref}
                    size="sm"
                    className={cn(
                      "w-full !rounded-full !px-3 !shadow-none max-w-[10.5rem]",
                      i === hi ? "!border-ink !bg-ink !text-white hover:!bg-ink/85" : "!border-[#d7d8d7] !bg-white !text-ink hover:!border-ink hover:!bg-white",
                    )}
                  />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {compare.map((g) => (
          <tbody key={g.group}>
            <tr>
              <th colSpan={plans.length + 1} scope="colgroup" className="pb-3 pt-9 text-left font-serif text-[1.3rem] font-normal text-ink">
                {g.group}
              </th>
            </tr>
            {g.rows.map((r) => (
              <tr key={r.feature} className="border-t border-[#d7d8d7] transition-colors hover:bg-[#f6f3ef]">
                <th scope="row" className="py-4 pr-4 font-normal text-ink">{r.feature}</th>
                {plans.map((p, i) => (
                  <td key={p.name} className={cn("px-2 py-4 text-center", hide(i))}>
                    {cell(r.values?.[i])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
