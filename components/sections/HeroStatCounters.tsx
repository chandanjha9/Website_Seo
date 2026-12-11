"use client";

import { useEffect, useRef, useState } from "react";

type Item = { value: string; label: string };

/** "1,500+" → { prefix: "", target: 1500, decimals: 0, unit: "", suffix: "+" }. Non-numeric values are shown as-is. */
function parse(value: string) {
  const m = value.trim().match(/^([^\d]*)(\d[\d,]*(?:\.\d+)?)([a-zA-Z]*)([+%×x]*)$/);
  if (!m) return null;
  const [, prefix, num, unit, suffix] = m;
  const clean = num.replace(/,/g, "");
  return { prefix, target: Number(clean), decimals: clean.includes(".") ? clean.split(".")[1].length : 0, grouped: num.includes(","), unit, suffix };
}

const DURATION = 1800;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Hero stats: numbers count up from zero (with a thin bar filling underneath) the first time the
 * bar scrolls into view. The server render shows the final values, so search engines, no-JS
 * visitors and reduced-motion users always see the real numbers.
 */
export function HeroStatCounters({ items }: { items: Item[] }) {
  const ref = useRef<HTMLDListElement>(null);
  // null = not animating (show final values); a number = progress 0…1
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / DURATION);
      setProgress(t);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    // Reset to zero just before observing; the first frame paints the zeros, then counting starts.
    raf = requestAnimationFrame(() => {
      setProgress(0);
      io.observe(el);
    });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <dl ref={ref} className="grid grid-cols-2 md:flex md:divide-x md:divide-white/15 [&>*:last-child:nth-child(odd)]:col-span-2">
      {items.map((s, i) => {
        const n = parse(s.value);
        // Each bar finishes a little after the previous one, so the row fills left to right.
        const local = progress === null ? 1 : ease(Math.min(1, Math.max(0, (progress * 1.25 - i * 0.06))));
        let shown: React.ReactNode = s.value;
        if (n) {
          const v = n.target * local;
          const text = n.decimals ? v.toFixed(n.decimals) : Math.round(v).toLocaleString("en-IN", { useGrouping: n.grouped });
          shown = (
            <>
              {n.prefix}
              {text}
              {n.unit}
              {n.suffix && <span className="text-secondary">{n.suffix}</span>}
            </>
          );
        }
        return (
          <div key={s.label} className="group flex flex-1 flex-col items-center justify-center px-4 py-5 text-center transition-colors hover:bg-white/5 md:py-6">
            <dt className="sr-only">{s.label}</dt>
            {/* Screen readers get the final value, not every intermediate number */}
            <dd className="sr-only">{s.value}</dd>
            <dd aria-hidden="true" className="font-mono text-[1.75rem] font-medium leading-none tracking-tight text-white tabular-nums md:text-[2.1rem]">
              {shown}
            </dd>
            <dd aria-hidden="true" className="mt-3 h-[3px] w-14 overflow-hidden rounded-full bg-white/15">
              <span
                className="block h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-primary),var(--color-secondary))] shadow-[0_0_10px_var(--color-primary)]"
                style={{ transform: `scaleX(${local})` }}
              />
            </dd>
            <dd className="mt-2.5 text-[0.8rem] font-medium uppercase tracking-[0.08em] text-primary-soft/85">{s.label}</dd>
          </div>
        );
      })}
    </dl>
  );
}
