import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { ADMIN_NAV } from "@/lib/admin/nav";
import { getSettings } from "@/lib/content/repository";
import { Sidebar } from "@/components/admin/Sidebar";
import { signOut } from "@/app/actions/auth";
import { ToastProvider } from "@/components/admin/Toast";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };

// The admin area is fully dynamic (per-user, per-request); it doesn't need a static shell.
export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requirePage();
  const settings = await getSettings();
  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => staff.permissions.has(i.permission)) })).filter((g) => g.items.length);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <Sidebar groups={groups} siteName={settings.general.siteName} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:px-8">
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-primary-dark">
            View website <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
          <Link href="/admin/account" className="text-right leading-tight hover:opacity-80" title="My account">
            <p className="text-sm font-medium text-slate-800">{staff.fullName}</p>
            <p className="text-xs text-slate-500">{staff.role?.label ?? "No role"}</p>
          </Link>
          <form action={signOut}>
            <button type="submit" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Sign out" title="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </header>
        <main className="px-4 py-6 md:px-8">
          <ToastProvider>{children}</ToastProvider>
        </main>
      </div>
    </div>
  );
}
