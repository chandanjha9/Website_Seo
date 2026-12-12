"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import type { MenuItem } from "@/lib/content/types";
import { cn } from "@/lib/utils";

type Props = { items: MenuItem[]; ctas: ReactNode[] };

/**
 * usePathname() is request data, so it must sit behind <Suspense> (Cache Components).
 * The fallback renders the same menu without the active-link highlight, so the static
 * HTML still contains every navigation link for crawlers.
 */
export function NavMenu(props: Props) {
  return (
    <Suspense fallback={<NavMenuInner {...props} pathname="" />}>
      <NavMenuWithPath {...props} />
    </Suspense>
  );
}

function NavMenuWithPath(props: Props) {
  return <NavMenuInner {...props} pathname={usePathname()} />;
}

function NavMenuInner({ items, ctas, pathname }: Props & { pathname: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [mobile, setMobile] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<number | null>(null);
  const [drawerTop, setDrawerTop] = useState(72);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const measureDrawerTop = () => {
    const bottom = toggleRef.current?.closest("header")?.getBoundingClientRect().bottom;
    if (typeof bottom === "number") setDrawerTop(Math.max(0, Math.round(bottom)));
  };

  // Close menus on navigation (reset state during render when the path changes)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
  }

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    if (!mobile) return;
    const onResize = () => {
      measureDrawerTop();
      if (window.innerWidth >= 1280) setMobile(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobile(false);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobile]);

  const isActive = (item: MenuItem) =>
    item.url === pathname ||
    item.children?.some((g) => g.url === pathname || g.children?.some((c) => c.url === pathname));

  // Sliding pill: follows the hovered / focused item and returns to the current page's item on leave.
  const [hover, setHover] = useState<number | null>(null);
  const activeIndex = items.findIndex((it) => isActive(it));
  const target = hover ?? (activeIndex >= 0 ? activeIndex : null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [pill, setPill] = useState({ x: 0, w: 0, show: false, animate: false });
  useLayoutEffect(() => {
    const measure = () => {
      const el = target === null ? null : itemRefs.current[target];
      // The first appearance jumps into place; after that every move glides.
      setPill((p) => (el ? { x: el.offsetLeft, w: el.offsetWidth, show: true, animate: p.show } : { ...p, show: false, animate: true }));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [target, items.length]);

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Main" className="hidden flex-1 items-center justify-between gap-4 xl:flex" onMouseLeave={() => setOpen(null)}>
        <ul
          className="relative mx-auto flex items-center gap-0.5 rounded-full border border-line/80 bg-surface/70 p-1"
          onPointerLeave={() => setHover(null)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(null);
          }}
        >
          <span
            aria-hidden="true"
            className={cn(
              "nav-slider pointer-events-none absolute inset-y-1 left-0 rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] shadow-[0_8px_18px_-8px_var(--color-primary-dark)]",
              !pill.animate && "no-anim",
            )}
            style={{ width: pill.w, transform: `translateX(${pill.x}px)`, opacity: pill.show ? 1 : 0 }}
          />
          {items.map((item, i) => (
            <li
              key={item.label}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              className="relative z-10"
              onMouseEnter={() => setOpen(item.children ? i : null)}
              onPointerEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
            >
              {item.children ? (
                <button
                  type="button"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? null : i)}
                  className={cn(
                    "flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[0.88rem] font-medium transition-colors duration-300",
                    target === i ? "text-white" : isActive(item) ? "text-primary-dark" : "text-ink",
                  )}
                >
                  {item.label}
                  <ChevronDown className={cn("size-4 transition-transform", open === i && "rotate-180")} aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={item.url}
                  className={cn(
                    "block whitespace-nowrap rounded-full px-3.5 py-1.5 text-[0.88rem] font-medium transition-colors duration-300",
                    target === i ? "text-white" : isActive(item) ? "text-primary-dark" : "text-ink",
                  )}
                >
                  {item.label}
                </Link>
              )}

              {item.children && open === i && (
                <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3">
                  <div
                    className="animate-fade-up [animation-duration:180ms] grid gap-6 rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-[var(--shadow-card-hover)]"
                    style={{ gridTemplateColumns: `repeat(${Math.min(item.children.length, 3)}, minmax(200px, 1fr))` }}
                  >
                    {item.children.map((group) => (
                      <div key={group.label}>
                        <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-primary-dark">{group.label}</p>
                        <ul className="space-y-0.5">
                          {(group.children ?? [group]).map((link) => (
                            <li key={link.url + link.label}>
                              <Link href={link.url} className="block rounded-lg px-2.5 py-2 hover:bg-primary-soft">
                                <span className="block text-sm font-medium text-ink">{link.label}</span>
                                {link.description && <span className="block text-xs text-muted">{link.description}</span>}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="flex shrink-0 items-center gap-2 [&>*]:whitespace-nowrap">{ctas}</div>
      </nav>

      {/* Mobile toggle */}
      <button
        ref={toggleRef}
        type="button"
        className="shrink-0 rounded-md p-2 text-ink xl:hidden"
        aria-label={mobile ? "Close menu" : "Open menu"}
        aria-expanded={mobile}
        onClick={() => {
          if (!mobile) measureDrawerTop();
          setMobile((m) => !m);
        }}
      >
        {mobile ? <X className="size-6" /> : <Menu className="size-6" />}
      </button>

      {/* Mobile drawer (portaled so sticky/backdrop-filter ancestors cannot clip position:fixed) */}
      {mobile &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-x-0 bottom-0 z-50 overflow-y-auto border-t border-line bg-white xl:hidden"
            style={{ top: drawerTop }}
          >
            <nav aria-label="Mobile" className="container-site py-4">
              <ul className="divide-y divide-line">
                {items.map((item, i) => (
                  <li key={item.label}>
                    {item.children ? (
                      <>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between py-3.5 text-left font-medium text-ink"
                          aria-expanded={mobileGroup === i}
                          onClick={() => setMobileGroup(mobileGroup === i ? null : i)}
                        >
                          {item.label}
                          <ChevronDown className={cn("size-5 transition-transform", mobileGroup === i && "rotate-180")} />
                        </button>
                        {mobileGroup === i && (
                          <div className="space-y-4 pb-4 pl-2">
                            {item.children.map((group) => (
                              <div key={group.label}>
                                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary-dark">{group.label}</p>
                                {(group.children ?? [group]).map((link) => (
                                  <Link
                                    key={link.url + link.label}
                                    href={link.url}
                                    onClick={() => setMobile(false)}
                                    className="block py-1.5 text-[0.95rem] text-body"
                                  >
                                    {link.label}
                                  </Link>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <Link
                        href={item.url}
                        onClick={() => setMobile(false)}
                        className="block py-3.5 font-medium text-ink"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              <div
                className="mt-6 grid gap-3 [&>*]:w-full"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a")) setMobile(false);
                }}
              >
                {ctas}
              </div>
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
