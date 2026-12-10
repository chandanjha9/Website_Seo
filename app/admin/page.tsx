import Link from "next/link";
import { FileText, Inbox, Newspaper, Tag, Briefcase, TrendingUp } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Card, PageHeader, StatusBadge, fmtDateTime } from "@/components/admin/ui";

export const metadata = { title: "Dashboard" };

const STATUSES = ["new", "contacted", "in_progress", "converted", "rejected"] as const;

export default async function Dashboard(props: PageProps<"/admin">) {
  const staff = await requirePage("dashboard.view");
  const sp = await props.searchParams;
  const db = await serverClient();
  const can = (p: string) => staff.permissions.has(p);
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 86400_000).toISOString();
  const nowIso = now.toISOString();
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

  const [inqToday, inqWeek, inqByStatus, clients, offers, pages, drafts, posts, recentInq, activity] = await Promise.all([
    can("inquiries.view") ? count(db.from("inquiries").select("id", { count: "exact", head: true }).gte("created_at", dayStart)) : null,
    can("inquiries.view") ? count(db.from("inquiries").select("id", { count: "exact", head: true }).gte("created_at", weekAgo)) : null,
    can("inquiries.view")
      ? Promise.all(STATUSES.map((s) => count(db.from("inquiries").select("id", { count: "exact", head: true }).eq("status", s))))
      : null,
    can("clients.view") ? count(db.from("clients").select("id", { count: "exact", head: true }).eq("status", "active")) : null,
    can("offers.manage") ? count(db.from("offers").select("id", { count: "exact", head: true }).eq("is_active", true).lte("starts_at", nowIso).gt("ends_at", nowIso)) : null,
    can("pages.view") ? count(db.from("pages").select("id", { count: "exact", head: true }).eq("status", "published").eq("is_enabled", true)) : null,
    can("pages.view") ? count(db.from("pages").select("id", { count: "exact", head: true }).not("draft", "is", null)) : null,
    can("blog.view") ? count(db.from("blogs").select("id", { count: "exact", head: true }).eq("status", "published")) : null,
    can("inquiries.view") ? db.from("inquiries").select("id, number, name, service, status, created_at").order("created_at", { ascending: false }).limit(6) : null,
    can("activity.view") ? db.from("activity_logs").select("id, action, entity_type, summary, created_at, profiles(full_name)").order("created_at", { ascending: false }).limit(8) : null,
  ]);

  const totalInq = inqByStatus?.reduce((a, b) => a + b, 0) ?? 0;
  const converted = inqByStatus?.[3] ?? 0;
  const stats = [
    inqToday !== null && { label: "Inquiries today", value: inqToday, icon: Inbox, href: "/admin/inquiries" },
    inqWeek !== null && { label: "Inquiries (7 days)", value: inqWeek, icon: TrendingUp, href: "/admin/inquiries" },
    inqByStatus && { label: "Conversion rate", value: totalInq ? `${Math.round((converted / totalInq) * 100)}%` : "—", icon: TrendingUp, href: "/admin/inquiries?status=converted" },
    clients !== null && { label: "Active clients", value: clients, icon: Briefcase, href: "/admin/clients" },
    pages !== null && { label: "Live pages", value: pages, icon: FileText, href: "/admin/pages" },
    drafts !== null && { label: "Pages with unpublished changes", value: drafts, icon: FileText, href: "/admin/pages" },
    posts !== null && { label: "Published posts", value: posts, icon: Newspaper, href: "/admin/blog" },
    offers !== null && { label: "Active offers", value: offers, icon: Tag, href: "/admin/offers" },
  ].filter(Boolean) as { label: string; value: string | number; icon: typeof Inbox; href: string }[];

  return (
    <>
      <PageHeader title={`Welcome, ${staff.fullName.split(" ")[0]}`} description="Live overview of your website and leads." />
      {sp.denied && <p className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">You don&apos;t have permission to open that page.</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{s.label}</p>
              <s.icon className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {recentInq && (
          <Card title="Recent inquiries" actions={<Link href="/admin/inquiries" className="text-sm text-primary-dark hover:underline">View all</Link>}>
            {inqByStatus && (
              <div className="mb-4 flex flex-wrap gap-2 text-xs">
                {STATUSES.map((s, i) => (
                  <Link key={s} href={`/admin/inquiries?status=${s}`} className="flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 hover:bg-slate-50">
                    <StatusBadge status={s} /> <span className="font-semibold text-slate-700">{inqByStatus[i]}</span>
                  </Link>
                ))}
              </div>
            )}
            {(recentInq.data ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No inquiries yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentInq.data!.map((q) => (
                  <li key={q.id}>
                    <Link href={`/admin/inquiries/${q.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50">
                      <div>
                        <p className="text-sm font-medium text-slate-800">#{q.number} · {q.name}</p>
                        <p className="text-xs text-slate-500">{q.service || "General"} · {fmtDateTime(q.created_at)}</p>
                      </div>
                      <StatusBadge status={q.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
        {activity && (
          <Card title="Recent activity" actions={<Link href="/admin/activity" className="text-sm text-primary-dark hover:underline">View all</Link>}>
            {(activity.data ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No activity yet.</p>
            ) : (
              <ul className="space-y-3">
                {activity.data!.map((a) => (
                  <li key={a.id} className="text-sm">
                    <p className="text-slate-700">
                      <span className="font-medium">{(a.profiles as unknown as { full_name: string } | null)?.full_name || "System"}</span>{" "}
                      {a.action}d {a.entity_type.replace(/_/g, " ")} {a.summary && <span className="text-slate-500">“{a.summary}”</span>}
                    </p>
                    <p className="text-xs text-slate-400">{fmtDateTime(a.created_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
