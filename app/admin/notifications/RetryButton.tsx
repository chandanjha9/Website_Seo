"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { retryFailed } from "../telegram/actions";

export function RetryButton({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <button type="button" disabled={pending} className={btn("secondary", "sm")} onClick={() => start(async () => {
      const r = await retryFailed();
      toast(r.ok ? r.message ?? "Retried" : r.error, r.ok ? "success" : "error");
      router.refresh();
    })}>
      <RotateCcw className="size-3.5" /> Retry {count} failed
    </button>
  );
}
