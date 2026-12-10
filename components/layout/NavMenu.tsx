"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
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

  // Close menus on navigation (reset state during render when the path changes)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
  }

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  const isActive = (item: MenuItem) =>
    item.url === pathname ||
    item.children?.some((g) => g.url === pathname || g.children?.some((c) => c.url === pathname));

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Main" className="hidden flex-1 items-center justify-end gap-1 lg:flex" onMouseLeave={() => setOpen(null)}>
        <ul className="flex items-center">
          {items.map((item, i) => (
            <li key={item.label} className="relative" onMouseEnter={() => setOpen(item.children ? i : null)}>
              {item.children ? (
                <button
                  type="button"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? null : i)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-3 py-2 text-[0.92rem] font-medium text-ink transition-colors hover:text-primary",
                    isActive(item) && "text-primary",
                  )}
                >
                  {item.label}
                  <ChevronDown className={cn("size-4 transition-transform", open === i && "rotate-180")} aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={item.url}
                  className={cn("block rounded-md px-3 py-2 text-[0.92rem] font-medium text-ink hover:text-primary", isActive(item) && "text-primary")}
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
        <div className="ml-3 flex items-center gap-2">{ctas}</div>
      </nav>

      {/* Mobile toggle */}
      <button
        type="button"
        className="rounded-md p-2 text-ink lg:hidden"
        aria-label={mobile ? "Close menu" : "Open menu"}
        aria-expanded={mobile}
        onClick={() => setMobile((m) => !m)}
      >
        {mobile ? <X className="size-6" /> : <Menu className="size-6" />}
      </button>

      {/* Mobile drawer */}
      {mobile && (
        <div className="fixed inset-x-0 bottom-0 top-[72px] z-50 overflow-y-auto bg-white lg:hidden">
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
                                <Link key={link.url + link.label} href={link.url} className="block py-1.5 text-[0.95rem] text-body">
                                  {link.label}
                                </Link>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <Link href={item.url} className="block py-3.5 font-medium text-ink">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-6 grid gap-3 [&>*]:w-full">{ctas}</div>
          </nav>
        </div>
      )}
    </>
  );
}
