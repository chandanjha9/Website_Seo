"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { LinkedText } from "@/components/ui/LinkedText";
import { cn } from "@/lib/utils";

const STEP_MS = 2500; // time on each step
const HOLD_MS = 3500; // pause on the finished row before starting again

/**
 * Process steps as a self-playing step-progress indicator: completed steps fill and show a check
 * that springs in, the current step's ring lights up and grows, upcoming steps stay faint, and the
 * connector fills (scaleX(current / (total − 1)), 0.5 s). It advances on its own while the section
 * is on screen and loops; clicking a step jumps to it. Reduced motion shows every step completed.
 */
export function ProcessSteps({ steps }: { steps: { title: string; text: string }[] }) {
  const [current, setCurrent] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const n = steps.length;
  const last = Math.max(1, n - 1);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => setReduced(mq.matches);
    const t = window.setTimeout(onMq, 0);
    mq.addEventListener("change", onMq);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener("change", onMq);
      io.disconnect();
    };
  }, []);

  // Auto-advance only while the section is visible; the last step holds a little longer, then it restarts.
  useEffect(() => {
    if (!visible || reduced || n < 2) return;
    const id = window.setTimeout(() => setCurrent((c) => (c >= n - 1 ? 0 : c + 1)), current >= n - 1 ? HOLD_MS : STEP_MS);
    return () => window.clearTimeout(id);
  }, [current, visible, reduced, n]);

  const shown = reduced ? n - 1 : current;

  return (
    <div ref={root} className="process-steps">
      <ol className="relative grid gap-8 md:grid-cols-2 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ "--n": n } as CSSProperties}>
        {/* Connector: runs from the centre of the first tile to the centre of the last one (desktop row) */}
        <span
          aria-hidden="true"
          className="step-track absolute left-7 top-7 hidden h-[3px] -translate-y-1/2 rounded-full bg-primary/15 lg:block"
          style={{ width: `calc(${n - 1} * ((100% - ${n - 1} * 2rem) / ${n} + 2rem))` }}
        >
          <span className="step-fill block h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-primary),var(--color-primary-dark))]" style={{ transform: `scaleX(${shown / last})` }} />
        </span>

        {steps.map((s, i) => {
          const done = i < shown;
          const on = i === shown;
          return (
            <li key={s.title} className={cn("step relative", done && "done", on && "on")} aria-current={on ? "step" : undefined}>
              <button
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`Step ${i + 1}: ${s.title}${done ? " (completed)" : on ? " (current)" : ""}`}
                className="step-dot relative z-10 grid size-14 place-items-center rounded-2xl font-mono text-xl font-medium"
              >
                {done ? <Check className="step-check size-6" strokeWidth={3} aria-hidden="true" /> : <span>{String(i + 1).padStart(2, "0")}</span>}
              </button>
              <h3 className="step-title mt-5 text-lg">{s.title}</h3>
              <p className="step-text mt-2 text-[0.94rem] text-muted"><LinkedText text={s.text} /></p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
