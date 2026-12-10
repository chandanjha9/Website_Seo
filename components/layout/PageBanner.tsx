import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { Accent } from "@/components/ui/Accent";
import type { MediaRef } from "@/lib/content/types";

export interface Crumb {
  label: string;
  href?: string;
}

export function PageBanner({
  eyebrow,
  title,
  description,
  image,
  crumbs,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  image?: MediaRef | null;
  crumbs: Crumb[];
}) {
  return (
    <section className="relative overflow-hidden bg-primary-soft py-14 md:py-20">
      {image && <Image src={image.url} alt="" fill priority className="object-cover opacity-15" sizes="100vw" />}
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-primary/10 blur-3xl" />
      <div className="container-site relative">
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3.5" aria-hidden="true" />}
                {c.href ? <Link href={c.href} className="hover:text-primary-dark">{c.label}</Link> : <span aria-current="page" className="text-ink">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        {eyebrow && <p className="mb-3 text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-primary-dark">{eyebrow}</p>}
        <h1 className="max-w-4xl text-[clamp(2rem,4.2vw,3.1rem)] leading-[1.15]">
          <Accent text={title} />
        </h1>
        {description && <p className="mt-4 max-w-2xl text-[1.06rem] text-muted">{description}</p>}
      </div>
    </section>
  );
}
