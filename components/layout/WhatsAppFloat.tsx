"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { WebsiteSettings } from "@/lib/content/types";
import { whatsappLink } from "@/lib/utils";
import { BrandIcon } from "@/components/ui/BrandIcon";

type WA = WebsiteSettings["whatsapp"];

/** Floating WhatsApp button; respects visibility setting and per-page number/message overrides. */
export function WhatsAppFloat({ whatsapp }: { whatsapp: WA }) {
  // usePathname() is request data → behind Suspense; the fallback uses the default number/message.
  return (
    <Suspense fallback={<FloatButton whatsapp={whatsapp} />}>
      <FloatWithPath whatsapp={whatsapp} />
    </Suspense>
  );
}

function FloatWithPath({ whatsapp }: { whatsapp: WA }) {
  return <FloatButton whatsapp={whatsapp} path={usePathname()} />;
}

function FloatButton({ whatsapp, path }: { whatsapp: WA; path?: string }) {
  // On phones it waits until the visitor scrolls, so it never covers the hero text and buttons.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 360);
    window.addEventListener("scroll", on, { passive: true });
    on();
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (!whatsapp.showFloatingButton) return null;
  const href = whatsappLink(whatsapp, { path });
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      data-shown={scrolled}
      className="group fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-whatsapp p-3 text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] ring-4 ring-white/70 transition-all duration-300 hover:scale-105 active:scale-95 max-md:pointer-events-none max-md:translate-y-20 max-md:opacity-0 max-md:data-[shown=true]:pointer-events-auto max-md:data-[shown=true]:translate-y-0 max-md:data-[shown=true]:opacity-100 md:bottom-6 md:right-6 md:p-3.5"
    >
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-whatsapp/40 motion-reduce:hidden" />
      <BrandIcon platform="whatsapp" className="size-6 md:size-7" />
      <span className="hidden pr-1 text-sm font-semibold sm:group-hover:inline">Chat with us</span>
    </a>
  );
}
