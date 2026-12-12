import type { Metadata } from "next";
import { NotFoundView } from "@/components/layout/NotFoundView";

/** Catches notFound() inside (public) routes without re-rendering Header/Footer from root app/not-found.tsx. */
export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function PublicNotFound() {
  return <NotFoundView />;
}
