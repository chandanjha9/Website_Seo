import type { Metadata } from "next";
import { LoginScreen } from "@/components/admin/LoginScreen";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

/** Hidden administrator login (not linked anywhere on the public site). */
export default function AdminLoginPage() {
  return <LoginScreen mode="admin" />;
}
