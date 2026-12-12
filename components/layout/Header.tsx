import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { getActiveOffers, getMenu, getSettings } from "@/lib/content/repository";
import { Logo } from "@/components/ui/Logo";
import { CtaButton } from "@/components/ui/CtaButton";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { whatsappLink } from "@/lib/utils";
import { NavMenu } from "./NavMenu";

/** Public header. By design it contains NO login / register / sign-up links. */
export async function Header() {
  const [settings, menu, topOffers] = await Promise.all([
    getSettings(),
    getMenu("header"),
    getActiveOffers("top_bar"),
  ]);
  const wa = whatsappLink(settings.whatsapp);
  const topOffer = topOffers[0];
  const topText = topOffer ? topOffer.title : settings.topBar.text;

  return (
    <>
      {settings.topBar.enabled && (
        <div className="bg-dark text-[0.8rem] text-white/85">
          <div className="container-site flex items-center justify-between gap-4 py-2">
            <p className="truncate">
              {topOffer?.cta ? (
                <Link href={topOffer.cta.url} className="hover:text-secondary">
                  <span className="mr-2 rounded bg-accent px-1.5 py-0.5 text-[0.7rem] font-semibold uppercase text-white">Offer</span>
                  {topText}
                </Link>
              ) : (
                topText
              )}
            </p>
            <div className="hidden shrink-0 items-center gap-5 md:flex">
              <a href={`mailto:${settings.contact.email}`} className="flex items-center gap-1.5 hover:text-white">
                <Mail className="size-3.5" aria-hidden="true" /> {settings.contact.email}
              </a>
              <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 hover:text-white">
                <Phone className="size-3.5" aria-hidden="true" /> {settings.contact.phone}
              </a>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-whatsapp hover:brightness-110">
                  <BrandIcon platform="whatsapp" className="size-3.5" /> Chat on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}
      <header className="site-header sticky top-0 z-40 border-b border-line">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/80"
        />
        <div className="container-site flex h-[72px] items-center justify-between gap-4 sm:gap-6">
          <Link href="/" className="min-w-0" aria-label={`${settings.general.siteName} home`}>
            <Logo general={settings.general} />
          </Link>
          <NavMenu
            items={menu}
            ctas={settings.headerCtas.map((c) => (
              <CtaButton key={c.url} cta={c} size="sm" />
            ))}
          />
        </div>
      </header>
    </>
  );
}
