"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative background video for the hero: muted, looping, inline. A smaller file is used on
 * small screens; users who prefer reduced motion get the still poster instead.
 */
export function HeroVideo({ url, mobileUrl, poster }: { url: string; mobileUrl?: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (mq.matches) v.pause();
      else v.play().catch(() => {});
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return (
    <>
      {/* Phones: the portrait hero is much taller than the 16:9 video, so instead of zooming the
          video ~5× it shows the whole frame at the top and a blurred still fills the rest. */}
      {poster && (
        <div aria-hidden="true" className="absolute inset-0 -z-30 scale-110 bg-cover bg-center blur-2xl md:hidden" style={{ backgroundImage: `url(${poster})` }} />
      )}
    <video
      ref={ref}
      className="absolute inset-0 -z-20 size-full object-cover max-md:bottom-auto max-md:aspect-video max-md:h-auto max-md:[mask-image:linear-gradient(to_bottom,#000_65%,transparent)]"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      aria-hidden="true"
      tabIndex={-1}
    >
      {mobileUrl && <source src={mobileUrl} type="video/mp4" media="(max-width: 767px)" />}
      <source src={url} type="video/mp4" />
    </video>
    </>
  );
}
