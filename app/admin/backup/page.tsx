import { Download } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { Card, PageHeader, btn } from "@/components/admin/ui";

export const metadata = { title: "Backup & Database" };

export default async function BackupPage() {
  await requirePage("backup.manage");
  return (
    <>
      <PageHeader title="Backup & Database" description="Download copies of your data. Store them somewhere safe — they may contain personal data of leads and clients." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Website content">
          <p className="mb-4 text-sm text-slate-500">Pages, sections, settings, menus, blog, offers, redirects, tools and media records.</p>
          <a download href="/admin/backup/export?scope=content" className={btn()}><Download className="size-4" /> Download JSON</a>
        </Card>
        <Card title="Leads & clients">
          <p className="mb-4 text-sm text-slate-500">Inquiries, internal notes and clients. Contains personal data.</p>
          <a download href="/admin/backup/export?scope=crm" className={btn("secondary")}><Download className="size-4" /> Download JSON</a>
        </Card>
        <Card title="Everything">
          <p className="mb-4 text-sm text-slate-500">Content and CRM in one file.</p>
          <a download href="/admin/backup/export?scope=all" className={btn("secondary")}><Download className="size-4" /> Download JSON</a>
        </Card>
      </div>
      <Card title="Automatic database backups" className="mt-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Supabase takes daily automatic backups of the whole database (kept 7 days on the Pro plan; on the Free plan, download exports here regularly).</li>
          <li>Point-in-time recovery is available as a Supabase Pro add-on.</li>
          <li>Restoring data overwrites live content, so it is done by a developer from the Supabase dashboard after your approval — there is deliberately no one-click restore here.</li>
        </ul>
      </Card>
    </>
  );
}
