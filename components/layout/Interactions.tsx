"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

/**
 * Site-wide micro-interactions, added progressively (the page works without them):
 *  - click ripple on buttons (.btn-fx); cards (.pcard) get a CSS press effect
 *  - scroll reveal for [data-reveal] elements (children of [data-stagger] get staggered delays)
 *  - header shadow once the page is scrolled
 */
export function Interactions() {
  return (
    <Suspense fallback={null}>
      <InteractionsInner />
    </Suspense>
  );
}

function InteractionsInner() {
  const path = usePathname();

  // Ripple + header state: set up once.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onDown = (e: PointerEvent) => {
      if (reduce || e.button !== 0) return;
      const host = (e.target as Element | null)?.closest<HTMLElement>(".btn-fx");
      if (!host) return;
      const r = host.getBoundingClientRect();
      const size = Math.hypot(r.width, r.height) * 2;
      const dot = document.createElement("span");
      dot.className = "fx-ripple";
      dot.setAttribute("aria-hidden", "true");
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - r.left - size / 2}px`;
      dot.style.top = `${e.clientY - r.top - size / 2}px`;
      host.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    };
    const header = document.querySelector<HTMLElement>(".site-header");
    const onScroll = () => header?.setAttribute("data-scrolled", String(window.scrollY > 8));
    document.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Reveal: re-scan after each navigation, since new sections mount.
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    document.querySelectorAll<HTMLElement>("[data-stagger]").forEach((list) => {
      Array.from(list.children).forEach((el, i) => {
        const child = el as HTMLElement;
        if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
        child.style.setProperty("--reveal-delay", `${Math.min(i, 6) * 70}ms`);
      });
    });
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    // Anything already on screen is shown immediately (no flash on load).
    const vh = window.innerHeight;
    for (const el of targets) if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add("is-in");
    root.classList.add("fx-ready");
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    targets.forEach((el) => !el.classList.contains("is-in") && io.observe(el));
    return () => io.disconnect();
  }, [path]);

  return null;
}
