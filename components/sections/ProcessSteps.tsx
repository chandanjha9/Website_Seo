"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { LinkedText } from "@/components/ui/LinkedText";
import { cn } from "@/lib/utils";

/** Steps start when the row enters at the bottom edge and are all complete once its top reaches 55% of the viewport. */
const END_AT = 0.55;

/**
 * Process steps as a scroll-driven step-progress indicator: as the visitor scrolls the row into view
 * the connector fills and each step completes in turn (check springs in, the current step's ring lights
 * up); by the time the row reaches the upper part of the screen every step is complete. Scrolling back
 * up reverses it. Reduced motion (and the server HTML before JS) shows every step completed.
 */
export function ProcessSteps({ steps }: { steps: { title: string; text: string }[] }) {
  const n = steps.length;
  const last = Math.max(1, n - 1);
  // 1 = finished; the first client frame works out the real value from the scroll position.
  const [progress, setProgress] = useState(1);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const measure = () => {
      raf = 0;
      if (mq.matches) return setProgress(1);
      const vh = window.innerHeight;
      const top = el.getBoundingClientRect().top;
      const p = (vh - top) / (vh * (1 - END_AT));
      setProgress(Math.min(1, Math.max(0, p)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    mq.addEventListener("change", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      mq.removeEventListener("change", onScroll);
    };
  }, []);

  // A step counts as reached once the line gets to it; the furthest reached step is the current one.
  // At the end every step is complete (all ticks); before that, the furthest reached step is the current one.
  const shown = progress >= 1 ? n : Math.min(n - 1, Math.floor(progress * last + 0.001));


  return (
    <div ref={root} className="process-steps">
      <ol className="relative grid gap-8 md:grid-cols-2 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ "--n": n } as CSSProperties}>
        {/* Connector: runs from the centre of the first tile to the centre of the last one (desktop row) */}
        <span
          aria-hidden="true"
          className="step-track absolute top-7 hidden h-[3px] -translate-y-1/2 rounded-full bg-primary/15 lg:block"
          style={{ left: `calc((100% - ${n - 1} * 2rem) / ${n} / 2)`, width: `calc(${n - 1} * ((100% - ${n - 1} * 2rem) / ${n} + 2rem))` }}
        >
          <span className="step-fill block h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-primary),var(--color-primary-dark))]" style={{ transform: `scaleX(${progress})` }} />
        </span>

        {steps.map((s, i) => {
          const done = i < shown;
          const on = i === shown;
          return (
            <li key={s.title} className={cn("step relative flex flex-col items-center text-center", done && "done", on && "on")} aria-current={on ? "step" : undefined}>
              <div
                role="img"
                aria-label={`Step ${i + 1}: ${s.title}${done ? " (completed)" : on ? " (current)" : ""}`}
                className="step-dot relative z-10 grid size-14 place-items-center rounded-2xl font-mono text-xl font-medium"
              >
                {done ? <Check className="step-check size-6" strokeWidth={3} aria-hidden="true" /> : <span>{String(i + 1).padStart(2, "0")}</span>}
              </div>
              <h3 className="step-title mt-5 text-lg">{s.title}</h3>
              <p className="step-text mx-auto mt-2 max-w-[17rem] text-[0.94rem] text-muted"><LinkedText text={s.text} /></p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
