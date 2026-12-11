import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getCurrentYear, getMenu, getSettings, getSocialLinks } from "@/lib/content/repository";
import { Logo } from "@/components/ui/Logo";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { whatsappLink } from "@/lib/utils";

export async function Footer() {
  const [settings, columns, legal, social, year] = await Promise.all([
    getSettings(),
    getMenu("footer"),
    getMenu("legal"),
    getSocialLinks(),
    getCurrentYear(),
  ]);
  const wa = whatsappLink(settings.whatsapp);
  const footerSocial = social.filter((s) => s.showIn.includes("footer"));
  const copyright = settings.footer.copyright
    .replace("{year}", String(year))
    .replace("{siteName}", settings.general.siteName);

  return (
    <footer className="relative overflow-hidden bg-dark bg-[radial-gradient(60%_80%_at_0%_0%,color-mix(in_srgb,var(--color-primary)_16%,transparent),transparent_60%)] text-[0.9rem] text-white/65 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,var(--color-primary),var(--color-accent),transparent)]">
      <div className="container-site grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)_1.3fr]">
        <div>
          <Logo general={settings.general} inverted />
          <p className="mt-4 max-w-xs leading-relaxed">{settings.footer.about}</p>
          {footerSocial.length > 0 && (
            <ul className="mt-5 flex gap-2.5">
              {footerSocial.map((s) => (
                <li key={s.id}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="grid size-9 place-items-center rounded-full bg-white/10 text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary hover:shadow-[0_8px_18px_-8px_var(--color-primary)]"
                  >
                    <BrandIcon platform={s.platform} className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {columns.map((col) => (
          <div key={col.label}>
            <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{col.label}</p>
            <ul className="space-y-2.5">
              {(col.children ?? []).map((l) => (
                <li key={l.url + l.label}>
                  <Link href={l.url} className="inline-block text-white/80 transition-all duration-200 hover:translate-x-1 hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Get in touch</p>
          <ul className="space-y-3">
            <li className="flex gap-2.5">
              <Phone className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
              <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="text-white/80 hover:text-white">{settings.contact.phone}</a>
            </li>
            <li className="flex gap-2.5">
              <Mail className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
              <a href={`mailto:${settings.contact.email}`} className="break-all text-white/80 hover:text-white">{settings.contact.email}</a>
            </li>
            <li className="flex gap-2.5">
              <MapPin className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{settings.contact.address}</span>
            </li>
            {settings.contact.hours && (
              <li className="flex gap-2.5">
                <Clock className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{settings.contact.hours}</span>
              </li>
            )}
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-fx mt-1 inline-flex items-center gap-2 rounded-xl bg-whatsapp px-4 py-2 text-sm font-semibold text-white hover:brightness-95">
                  <BrandIcon platform="whatsapp" className="size-4" /> Chat on WhatsApp
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col items-center justify-between gap-3 py-5 text-[0.82rem] md:flex-row">
          <p>{copyright}</p>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1">
            {legal.map((l) => (
              <li key={l.url}>
                <Link href={l.url} className="hover:text-white">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
