import Link from "next/link";
import type { SeoTool } from "@/lib/content/types";
import { Icon } from "@/components/ui/Icon";

const BADGE: Record<SeoTool["availability"], { label: string; cls: string } | null> = {
  ready: { label: "Free", cls: "bg-success/10 text-success" },
  server: { label: "Free", cls: "bg-success/10 text-success" },
  requires_api: { label: "Coming soon", cls: "bg-secondary/15 text-[#9a6500]" },
};

export function ToolCard({ tool }: { tool: SeoTool }) {
  const badge = BADGE[tool.availability];
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="pcard group flex h-full gap-4 rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-dark ring-1 ring-primary/10 transition-all duration-300 group-hover:-rotate-6 group-hover:bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] group-hover:text-white">
        <Icon name={tool.icon} className="size-6" />
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">{tool.name}</span>
          {badge && <span className={`rounded-full px-2 py-0.5 text-[0.68rem] font-semibold uppercase ${badge.cls}`}>{badge.label}</span>}
        </span>
        <span className="mt-1 block text-sm text-muted">{tool.shortDescription}</span>
      </span>
    </Link>
  );
}
