"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/admin/Toast";
import { updateTool } from "./actions";

export function ToolToggle({ toolKey, enabled }: { toolKey: string; enabled: boolean }) {
  const [on, setOn] = useState(enabled);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Visible on website"
      disabled={pending}
      onClick={() => start(async () => {
        const r = await updateTool(toolKey, { is_enabled: !on });
        if (r.ok) setOn(!on);
        toast(r.ok ? (!on ? "Tool is now visible" : "Tool hidden") : r.error, r.ok ? "success" : "error");
      })}
      className={`relative h-6 w-11 rounded-full transition-colors ${on ? "bg-primary" : "bg-slate-300"}`}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
