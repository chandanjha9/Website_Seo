"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BadgeCheck, Pause, Play, Star } from "lucide-react";
import type { CtaLink, Heading, TestimonialItem } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { CtaButton } from "@/components/ui/CtaButton";
import { LinkedText } from "@/components/ui/LinkedText";
import { cn } from "@/lib/utils";

const ALL = "All";
const DURATIONS = [54, 66, 60]; // seconds per loop for the three desktop columns

/**
 * Review wall: summary + filters on the left, three columns of reviews scrolling forever on the right.
 * Score and counts are calculated from the reviews themselves (nothing hard-coded).
 * Filtering dims the other cards instead of reflowing; hover / focus / touch-press pauses a column.
 */
export function TestimonialWall({ heading, items, cta, whatsappHref }: { heading: Heading; items: TestimonialItem[]; cta?: CtaLink | null; whatsappHref: string | null }) {
  const [filter, setFilter] = useState(ALL);
  const [paused, setPaused] = useState(false);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();

  const tags = useMemo(() => {
    const seen = new Map<string, number>();
    for (const i of items) if (i.tag) seen.set(i.tag, (seen.get(i.tag) ?? 0) + 1);
    return [ALL, ...[...seen.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 5)];
  }, [items]);

  const rated = items.filter((i) => i.rating);
  const score = rated.length ? rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length : null;
  const matching = filter === ALL ? items.length : items.filter((i) => i.tag === filter).length;

  // Spread reviews over three columns (round-robin keeps the mix even).
  const columns = [0, 1, 2].map((c) => items.filter((_, i) => i % 3 === c));

  const onChipKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + tags.length) % tags.length;
    setFilter(tags[next]);
    chipRefs.current[next]?.focus();
  };

  return (
    <div className={cn("review-wall grid items-start gap-10 lg:grid-cols-[350px_1fr] lg:gap-14", paused && "is-paused")}>
      {/* ---------- Left: summary + controls ---------- */}
      <div className="min-w-0" data-reveal>
        {heading.eyebrow && (
          <p className="inline-flex rounded-full bg-primary-soft px-3.5 py-1.5 text-[0.78rem] font-semibold text-primary-dark ring-1 ring-primary/20">{heading.eyebrow}</p>
        )}
        <h2 className="review-wall-title mt-4 text-[clamp(2.2rem,5vw,50px)] font-extrabold leading-[1.04] tracking-[-0.03em]">
          <Accent text={heading.title} />
        </h2>
        {heading.subtitle && <p className="mt-4 text-[1.02rem] text-muted"><LinkedText text={heading.subtitle} /></p>}

        {score !== null && (
          <div className="mt-6 flex items-center gap-4 rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
            <span className="font-mono text-[2.6rem] font-semibold leading-none tracking-tight text-ink">{score.toFixed(1)}</span>
            <span>
              <Stars rating={score} className="size-[18px]" label={`Average ${score.toFixed(1)} out of 5`} />
              <span className="mt-1 block text-sm text-muted">
                from {rated.length.toLocaleString("en-IN")} client review{rated.length === 1 ? "" : "s"}
              </span>
            </span>
          </div>
        )}

        {tags.length > 1 && (
          <div
            role="radiogroup"
            aria-label="Filter reviews by service"
            className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {tags.map((t, i) => {
              const on = filter === t;
              return (
                <button
                  key={t}
                  ref={(el) => { chipRefs.current[i] = el; }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setFilter(t)}
                  onKeyDown={(e) => onChipKey(e, i)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-95",
                    on ? "border-primary-dark bg-primary-dark text-white shadow-[0_8px_18px_-10px_var(--color-primary-dark)]" : "border-line bg-white text-ink hover:border-primary/60 hover:text-primary-dark",
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-4 text-sm text-muted" aria-live="polite">
          {filter === ALL ? (
            <><strong className="text-ink">{items.length}</strong> reviews from our clients</>
          ) : (
            <><strong className="text-ink">{matching}</strong> review{matching === 1 ? "" : "s"} mention {filter}</>
          )}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {cta?.label && cta.url && <CtaButton cta={{ ...cta, variant: cta.variant ?? "primary" }} whatsappHref={whatsappHref} />}
          <button
            type="button"
            aria-pressed={paused}
            aria-controls={`${uid}-wall`}
            onClick={() => setPaused((p) => !p)}
            className="btn-fx review-wall-pause inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink hover:border-primary-dark"
          >
            {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      </div>

      {/* ---------- Right: the wall ---------- */}
      <div id={`${uid}-wall`} className="review-wall-viewport min-w-0" aria-label="Client reviews">
        {/* Phones: one column with every review */}
        <div className="md:hidden">
          <Column items={items} filter={filter} duration={Math.max(40, items.length * 7)} />
        </div>
        {/* Tablet / desktop: three columns, the middle one runs the other way */}
        <div className="hidden gap-5 md:grid md:grid-cols-3">
          {columns.map((col, c) => (
            <Column key={c} items={col} filter={filter} duration={DURATIONS[c]} reverse={c === 1} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Column({ items, filter, duration, reverse }: { items: TestimonialItem[]; filter: string; duration: number; reverse?: boolean }) {
  const [held, setHeld] = useState(false);
  if (items.length === 0) return <div />;
  // Touch: a press toggles the pause (mouse users pause by hovering, keyboard users by focusing).
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "touch") setHeld((h) => !h);
  };
  return (
    <div
      className={cn("review-col", held && "is-held")}
      onPointerDown={onPointerDown}
      tabIndex={0}
      role="group"
      aria-label="Scrolling reviews (paused while focused)"
    >
      <ul className={cn("review-track", reverse && "is-reverse")} style={{ animationDuration: `${duration}s` }}>
        {items.map((it, i) => <Card key={`a${i}`} item={it} filter={filter} />)}
        {/* Second copy makes the loop seamless; hidden from screen readers and keyboard */}
        {items.map((it, i) => <Card key={`b${i}`} item={it} filter={filter} copy />)}
      </ul>
    </div>
  );
}

function Card({ item, filter, copy }: { item: TestimonialItem; filter: string; copy?: boolean }) {
  const dim = filter !== ALL && item.tag !== filter;
  return (
    <li
      aria-hidden={copy || undefined}
      className={cn(
        "review-card rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)] transition-[opacity,filter,transform] duration-300",
        copy && "review-copy",
        dim && "is-dimmed",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        {item.rating ? <Stars rating={item.rating} className="size-4" label={`${item.rating} out of 5 stars`} /> : <span />}
        {item.tag && <span className="truncate rounded-full bg-primary-soft px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide text-primary-dark">{item.tag}</span>}
      </div>
      <blockquote className="mt-3 text-[15px] leading-relaxed text-ink">“<Highlighted quote={item.quote} phrase={item.highlight} />”</blockquote>
      <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] text-sm font-semibold text-white">
          {item.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <span className="min-w-0 text-sm">
          <span className="flex items-center gap-1 font-semibold text-ink">
            <span className="truncate">{item.name}</span>
            {item.verified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified client" />}
          </span>
          <span className="block truncate text-xs text-muted">{[item.role, item.date].filter(Boolean).join(" · ")}</span>
        </span>
      </div>
    </li>
  );
}

function Highlighted({ quote, phrase }: { quote: string; phrase?: string }) {
  const at = phrase ? quote.indexOf(phrase) : -1;
  if (!phrase || at < 0) return <>{quote}</>;
  return (
    <>
      {quote.slice(0, at)}
      <mark className="review-mark">{phrase}</mark>
      {quote.slice(at + phrase.length)}
    </>
  );
}

function Stars({ rating, className, label }: { rating: number; className: string; label: string }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, s) => (
        <Star key={s} aria-hidden="true" className={cn(className, s < Math.round(rating) ? "fill-secondary text-secondary" : "fill-line text-line")} />
      ))}
    </span>
  );
}
