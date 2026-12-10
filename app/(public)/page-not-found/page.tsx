import type { Metadata } from "next";
import { NotFoundView } from "@/components/layout/NotFoundView";

/** Target of proxy.ts rewrites for unknown URLs (served with HTTP 404). */
export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function PageNotFound() {
  return <NotFoundView />;
}
