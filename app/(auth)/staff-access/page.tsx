import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginScreen } from "@/components/admin/LoginScreen";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

async function WithNext({ searchParams }: { searchParams: PageProps<"/staff-access">["searchParams"] }) {
  const sp = await searchParams;
  return <LoginScreen mode="staff" next={typeof sp.next === "string" ? sp.next : undefined} />;
}

/** Hidden staff login for admin-created users (not linked anywhere on the public site). */
export default function StaffLoginPage(props: PageProps<"/staff-access">) {
  return (
    <Suspense fallback={<LoginScreen mode="staff" />}>
      <WithNext searchParams={props.searchParams} />
    </Suspense>
  );
}
