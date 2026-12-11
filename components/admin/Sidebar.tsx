"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightLeft, Bell, Briefcase, DatabaseBackup, FileText, History, House, Image, Inbox, LayoutDashboard,
  Menu, MessageCircle, Newspaper, PanelTop, Search, Send, Settings, Share2, ShieldCheck, SquareStack, Tag, UserCog, Wrench, X,
  type LucideIcon,
} from "lucide-react";
import type { NavGroup } from "@/lib/admin/nav";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  ArrowRightLeft, Bell, Briefcase, DatabaseBackup, FileText, History, House, Image, Inbox, LayoutDashboard,
  Menu, MessageCircle, Newspaper, PanelTop, Search, Send, Settings, Share2, ShieldCheck, SquareStack, Tag, UserCog, Wrench,
};

export function Sidebar({ groups, siteName }: { groups: NavGroup[]; siteName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const nav = (
    <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="px-3 pb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-500">{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = ICONS[item.icon] ?? FileText;
              if (item.soon) {
                return (
                  <li key={item.href}>
                    <span className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-500" title={`Available in ${item.soon}`}>
                      <Icon className="size-4" aria-hidden="true" /> {item.label}
                      <span className="ml-auto rounded bg-slate-800 px-1.5 py-0.5 text-[0.62rem] uppercase text-slate-400">{item.soon}</span>
                    </span>
                  </li>
                );
              }
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive(item.href) ? "bg-primary/15 font-medium text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className={cn("size-4", isActive(item.href) && "text-primary")} aria-hidden="true" /> {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed left-3 top-3 z-40 rounded-lg bg-slate-900 p-2 text-white lg:hidden" aria-label="Open admin menu">
        <Menu className="size-5" />
      </button>
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/admin" className="font-semibold text-white">
            {siteName} <span className="ml-1 rounded bg-primary px-1.5 py-0.5 text-[0.65rem] uppercase">Admin</span>
          </Link>
          <button type="button" onClick={() => setOpen(false)} className="text-slate-400 lg:hidden" aria-label="Close admin menu"><X className="size-5" /></button>
        </div>
        {nav}
      </aside>
    </>
  );
}
