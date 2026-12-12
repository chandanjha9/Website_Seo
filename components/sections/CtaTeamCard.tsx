"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2 } from "lucide-react";
import type { CtaSection } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { CtaButton } from "@/components/ui/CtaButton";
import { LinkedText } from "@/components/ui/LinkedText";
import { cn, fillText } from "@/lib/utils";

type Data = CtaSection["data"];
export type TeamContact = { name: string; role?: string; photo?: { url: string; alt: string } | null; replyTime?: string; href: string | null };

const DAYS: Record<string, number[]> = { "mon-sat": [1, 2, 3, 4, 5, 6], "mon-fri": [1, 2, 3, 4, 5], all: [0, 1, 2, 3, 4, 5, 6] };

/** Is the team inside its office hours right now (India time)? Returns the opening time when it isn't. */
function officeStatus(hours: Data["hours"]): { online: boolean; opens?: string } {
  const from = hours?.from ?? "09:30";
  const to = hours?.to ?? "18:30";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  const now = Number(parts.hour) * 60 + Number(parts.minute);
  const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return (h || 0) * 60 + (m || 0); };
  const openDay = (DAYS[hours?.days ?? "mon-sat"] ?? DAYS["mon-sat"]).includes(day);
  const online = openDay && now >= toMin(from) && now < toMin(to);
  const [h, m] = from.split(":").map(Number);
  const opens = new Date(2000, 0, 1, h || 0, m || 0).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  return { online, opens };
}

/**
 * "Talk to our strategists" card: pitch + tick list on the left, WhatsApp contacts and a
 * book-a-call box on the right. The online badge follows the configured office hours (IST);
 * it is worked out in the browser so a cached page never shows a stale status.
 */
export function CtaTeamCard({ data: d, contacts }: { data: Data; contacts: TeamContact[] }) {
  const [status, setStatus] = useState<{ online: boolean; opens?: string } | null>(null);
  useEffect(() => {
    const tick = () => setStatus(officeStatus(d.hours));
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [d.hours]);
  const online = status?.online ?? false;
  const L = d.labels ?? {};

  return (
    <div data-reveal className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[24px] border border-line bg-white shadow-[var(--shadow-card-hover)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
      {/* ---------- Left: pitch ---------- */}
      <div className="relative bg-[radial-gradient(90%_80%_at_0%_0%,color-mix(in_srgb,var(--color-primary)_14%,transparent),transparent_70%)] p-7 md:p-10 lg:border-r lg:border-line">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-dark">
          <span className={cn("relative grid size-2.5 place-items-center")}>
            {online && <span className="absolute inset-0 animate-ping rounded-full bg-success/60 motion-reduce:hidden" />}
            <span className={cn("relative size-2 rounded-full", online ? "bg-success" : "bg-secondary")} />
          </span>
          {/* Until the browser has checked office hours, show the team name only (never a false "online"). */}
          {status === null
            ? "Our team"
            : online
              ? fillText(L.online, {}, "Team online right now")
              : fillText(L.offline, { time: status.opens ?? "" }, "Team back at {time}")}
        </p>
        <h2 className="mt-4 text-[clamp(1.6rem,2.8vw,2.15rem)] leading-tight [&_.accent]:!text-primary">
          <Accent text={d.title} />
        </h2>
        {d.text && <p className="mt-3 text-[0.98rem] text-muted"><LinkedText text={d.text} /></p>}
        {d.points && d.points.length > 0 && (
          <ul className="mt-5 space-y-2.5">
            {d.points.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-[0.95rem] font-medium text-ink">
                <CheckCircle2 className="size-5 shrink-0 fill-primary text-white" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
        )}
        {d.meta && d.meta.length > 0 && (
          <dl className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-sm">
            {d.meta.map((m) => (
              <div key={m.label} className="flex items-baseline gap-1.5">
                <dt className="sr-only">{m.label}</dt>
                <dd className="font-semibold text-ink">{m.value}</dd>
                <dd className="text-muted">{m.label}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {/* ---------- Right: people + call ---------- */}
      <div className="space-y-3.5 p-5 md:p-8" data-stagger>
        {contacts.map((c) => (
          <div key={c.name} className="pcard flex items-center gap-4 rounded-2xl border border-line bg-white p-3.5 pr-4 sm:p-4">
            <span className="relative shrink-0">
              {c.photo?.url ? (
                <Image src={c.photo.url} alt={c.photo.alt || c.name} width={64} height={64} className="size-14 rounded-full object-cover ring-2 ring-primary-soft sm:size-16" />
              ) : (
                <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] text-lg font-semibold text-white ring-4 ring-primary-soft sm:size-16">
                  {c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                </span>
              )}
              <span aria-hidden="true" className={cn("absolute bottom-0.5 right-0.5 size-3.5 rounded-full ring-2 ring-white", online ? "bg-success" : "bg-line")} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[1.05rem] font-semibold text-ink">{c.name}</span>
              <span className={cn("block truncate text-xs", online ? "text-success" : "text-muted")}>
                {[
                  c.role,
                  online
                    ? fillText(L.personOnline, { reply: c.replyTime || "replies in minutes" }, "Online, {reply}")
                    : fillText(L.personOffline, { time: status?.opens ?? "office hours" }, "Replies from {time}"),
                ].filter(Boolean).join(" · ")}
              </span>
            </span>
            {c.href && (
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat with ${c.name} on WhatsApp`}
                className="btn-fx inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-whatsapp px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgb(37_211_102)] sm:px-4"
              >
                <BrandIcon platform="whatsapp" className="size-4" />
                <span className="hidden sm:inline">{L.chat || "Chat now"}</span>
              </a>
            )}
          </div>
        ))}

        {d.call?.title && (
          <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-accent/45 bg-[color-mix(in_srgb,var(--color-accent)_5%,white)] p-4 sm:flex-row sm:items-center">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--color-accent)_12%,white)] text-accent">
              <CalendarDays className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{d.call.title}</span>
              {d.call.text && <span className="block text-sm text-muted">{d.call.text}</span>}
            </span>
            {d.call.cta?.label && d.call.cta.url && <CtaButton cta={{ ...d.call.cta, variant: d.call.cta.variant ?? "primary" }} size="sm" className="shrink-0" />}
          </div>
        )}
      </div>
    </div>
  );
}
