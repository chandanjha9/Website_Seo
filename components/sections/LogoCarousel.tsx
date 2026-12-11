"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent as RPointerEvent } from "react";
import {
  Building2, Coffee, Cpu, Dumbbell, Feather, Flame, Flower2, GraduationCap, Hammer, Leaf, Mountain, PawPrint,
  Shield, Shirt, ShoppingBasket, Smile, Sofa, Stethoscope, Sun, Tent, TrendingUp, UtensilsCrossed, Wheat, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import type { LogoCarouselItem, LogoCarouselSection } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { SectionShell } from "./shared";
import { cn } from "@/lib/utils";

const MARKS: Record<LogoCarouselItem["mark"], LucideIcon> = {
  leaf: Leaf, flame: Flame, mountain: Mountain, cpu: Cpu, utensils: UtensilsCrossed, paw: PawPrint, dumbbell: Dumbbell,
  smile: Smile, shirt: Shirt, sofa: Sofa, basket: ShoppingBasket, sun: Sun, coffee: Coffee, stethoscope: Stethoscope,
  building: Building2, graduation: GraduationCap, wrench: Wrench, flower: Flower2, feather: Feather, zap: Zap, tent: Tent,
  wheat: Wheat, shield: Shield, hammer: Hammer,
};

const TYPE: Record<NonNullable<LogoCarouselItem["typeStyle"]>, string> = {
  serif: "font-serif text-[1.3rem] leading-none md:text-[1.45rem]",
  "serif-italic": "font-serif italic text-[1.3rem] leading-none md:text-[1.45rem]",
  "sans-heavy": "font-extrabold tracking-[-0.03em] text-[0.98rem] leading-none md:text-[1.08rem]",
  "sans-caps": "font-semibold uppercase tracking-[0.16em] text-[0.68rem] leading-tight md:text-[0.74rem]",
  mono: "font-mono font-medium tracking-tight text-[0.86rem] leading-none md:text-[0.95rem]",
  "sans-light": "font-light tracking-[0.04em] text-[1rem] leading-none md:text-[1.1rem]",
};

const safeColor = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#1ea8aa");

export function LogoCarouselBlock({ section }: { section: LogoCarouselSection }) {
  const d = section.data;
  const items = d.items.filter((i) => i.name);
  const [selected, setSelected] = useState<LogoCarouselItem | null>(null);
  if (items.length === 0) return null;
  const half = Math.ceil(items.length / 2);
  const rows = items.length > 5 ? [items.slice(0, half), items.slice(half)] : [items];

  return (
    <SectionShell style={section.style}>
      <div className="overflow-hidden rounded-[30px] border border-line bg-[linear-gradient(180deg,white,color-mix(in_srgb,var(--color-primary-soft)_55%,white))] py-8 shadow-[var(--shadow-card)] md:py-10" data-reveal>
        <div className="flex items-start justify-between gap-5 px-6 md:px-10">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-primary-dark">
              <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] text-white">
                <TrendingUp className="size-4" />
              </span>
              {d.eyebrow || "Our clients"}
            </p>
            <h2 className="mt-3 font-serif text-[clamp(1.9rem,4vw,2.9rem)] font-normal leading-[1.08] tracking-[-0.01em] [&_.accent]:italic">
              <Accent text={d.title} />
            </h2>
            {d.subtitle && <p className="mt-3 max-w-2xl text-[1rem] text-muted">{d.subtitle}</p>}
          </div>
        </div>

        <div className="mt-8 space-y-4">
          {rows.map((row, r) => (
            <MarqueeRow key={r} items={row} direction={r === 0 ? -1 : 1} selected={selected} onSelect={setSelected} />
          ))}
        </div>

        <div className="px-6 md:px-10" aria-live="polite">
          {selected && <QuotePanel item={selected} onClose={() => setSelected(null)} />}
        </div>
        {!selected && <p className="mt-5 px-6 text-center text-xs text-muted md:px-10">Tap a logo to see what we did for them.</p>}
      </div>
    </SectionShell>
  );
}

function MarqueeRow({
  items, direction, selected, onSelect,
}: { items: LogoCarouselItem[]; direction: 1 | -1; selected: LogoCarouselItem | null; onSelect: (i: LogoCarouselItem) => void }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLDivElement>(null);
  const st = useRef({ x: 0, v: 0, drag: false, lastX: 0, lastT: 0, dragV: 0, moved: 0, snap: null as number | null });

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)");
    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const s = st.current;
      const setW = firstSet.current?.offsetWidth ?? 0;
      if (setW > 0) {
        const cruise = reduce.matches ? 0 : (phone.matches ? 34 : 46) * direction;
        if (!s.drag) {
          if (s.snap !== null) {
            s.x += (s.snap - s.x) * Math.min(1, dt * 9);
            if (Math.abs(s.snap - s.x) < 0.5) s.snap = null;
            s.v = 0;
          } else {
            // Ease back to the cruise speed after a drag (momentum).
            s.v += (cruise - s.v) * Math.min(1, dt * (Math.abs(s.v) > Math.abs(cruise) + 1 ? 2.2 : 3.5));
            s.x += s.v * dt;
          }
        }
        // Wrap by the width of one set, so the clones make the row look endless.
        while (s.x <= -setW) { s.x += setW; if (s.snap !== null) s.snap += setW; }
        while (s.x > 0) { s.x -= setW; if (s.snap !== null) s.snap -= setW; }
        if (track.current) track.current.style.transform = `translate3d(${s.x}px,0,0)`;
        // Focusing a tile makes the browser scroll this overflow box natively; the transform does the moving instead.
        if (viewport.current && viewport.current.scrollLeft !== 0) viewport.current.scrollLeft = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [direction]);

  const onPointerDown = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    const s = st.current;
    s.drag = true;
    s.snap = null;
    s.lastX = e.clientX;
    s.lastT = performance.now();
    s.dragV = 0;
    s.moved = 0;
  };
  const onPointerMove = (e: RPointerEvent) => {
    const s = st.current;
    if (!s.drag) return;
    const now = performance.now();
    const dx = e.clientX - s.lastX;
    s.x += dx;
    s.moved += Math.abs(dx);
    // Capture only once it is clearly a drag, so a simple tap still clicks the logo underneath.
    if (s.moved > 6 && !viewport.current?.hasPointerCapture(e.pointerId)) viewport.current?.setPointerCapture(e.pointerId);
    const dt = Math.max(1, now - s.lastT) / 1000;
    s.dragV = s.dragV * 0.6 + (dx / dt) * 0.4;
    s.lastX = e.clientX;
    s.lastT = now;
  };
  const endDrag = () => {
    const s = st.current;
    if (!s.drag) return;
    s.drag = false;
    s.v = Math.max(-2400, Math.min(2400, s.dragV)); // fling, then eases back to cruising
  };

  // Keyboard focus slides the focused logo into the middle of the view.
  const onFocus = (e: FocusEvent) => {
    const s = st.current;
    // Mouse / touch focus (a tap) must not move the row; only keyboard focus does.
    if (!(e.target as HTMLElement).matches(":focus-visible")) return;
    const tile = (e.target as HTMLElement).closest<HTMLElement>("[data-tile]");
    const vp = viewport.current;
    if (!tile || !vp) return;
    s.snap = -(tile.offsetLeft - (vp.clientWidth - tile.offsetWidth) / 2);
  };

  const select = useCallback(
    (item: LogoCarouselItem) => {
      if (st.current.moved > 6) return; // that was a drag, not a tap
      onSelect(item);
    },
    [onSelect],
  );

  const set = (clone: boolean) =>
    items.map((it, i) => (
      <LogoTile key={`${clone ? "c" : "r"}${i}`} item={it} clone={clone} active={selected === it} onSelect={select} />
    ));

  return (
    <div
      ref={viewport}
      className="logo-row relative cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
      onPointerLeave={endDrag}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onFocus={onFocus}
    >
      <div ref={track} className="flex w-max will-change-transform">
        <div ref={firstSet} className="flex gap-4 pr-4 py-2">{set(false)}</div>
        <div className="flex gap-4 pr-4 py-2" aria-hidden="true">{set(true)}</div>
        <div className="flex gap-4 pr-4 py-2" aria-hidden="true">{set(true)}</div>
      </div>
    </div>
  );
}

function LogoTile({ item, clone, active, onSelect }: { item: LogoCarouselItem; clone: boolean; active: boolean; onSelect: (i: LogoCarouselItem) => void }) {
  const Mark = MARKS[item.mark] ?? Leaf;
  return (
    <button
      type="button"
      data-tile
      tabIndex={clone ? -1 : 0}
      aria-pressed={clone ? undefined : active}
      aria-label={clone ? undefined : `${item.name}, ${item.place}. Show their story`}
      onClick={() => onSelect(item)}
      onDragStart={(e) => e.preventDefault()}
      style={{ "--brand": safeColor(item.color) } as CSSProperties}
      className={cn("logo-tile flex h-[70px] w-[166px] shrink-0 items-center gap-2.5 rounded-[20px] bg-white px-3.5 text-left md:h-24 md:w-56 md:gap-3 md:px-5", active && "is-active")}
    >
      <Mark aria-hidden="true" className="logo-mark size-7 shrink-0 md:size-9" strokeWidth={1.75} />
      <span className="min-w-0">
        <span className={cn("logo-word block truncate", TYPE[item.typeStyle ?? "sans-heavy"])}>{item.name}</span>
        <span className="mt-1 block truncate text-[0.66rem] uppercase tracking-[0.12em] text-muted md:text-[0.7rem]">{item.place}</span>
      </span>
    </button>
  );
}

function QuotePanel({ item, onClose }: { item: LogoCarouselItem; onClose: () => void }) {
  const Mark = MARKS[item.mark] ?? Leaf;
  return (
    <figure className="quote-panel on-dark relative mt-6 grid gap-6 overflow-hidden rounded-[24px] bg-dark bg-[radial-gradient(80%_120%_at_100%_0%,color-mix(in_srgb,var(--color-primary)_32%,transparent),transparent_60%)] p-6 text-white/85 md:grid-cols-[auto_1fr_auto] md:items-center md:p-8">
      <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${safeColor(item.color)} 22%, transparent)`, color: "#fff" }}>
        <Mark className="size-7" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/55">
          {item.name} · {item.place}{item.industry ? ` · ${item.industry}` : ""}
          {item.sample && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[0.62rem] tracking-[0.1em] text-secondary">Sample</span>}
        </p>
        {item.quote && <blockquote className="mt-2 font-serif text-[1.25rem] leading-snug text-white md:text-[1.45rem]">“{item.quote}”</blockquote>}
        {item.author && <figcaption className="mt-2 text-sm text-white/65">— {item.author}, {item.name}</figcaption>}
      </div>
      {item.statValue && (
        <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 md:text-right">
          <p className="font-mono text-[2rem] font-medium leading-none text-[#a8e6dc]">{item.statValue}</p>
          {item.statLabel && <p className="mt-1.5 text-xs uppercase tracking-[0.12em] text-white/60">{item.statLabel}</p>}
        </div>
      )}
      <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
        Close
      </button>
    </figure>
  );
}
