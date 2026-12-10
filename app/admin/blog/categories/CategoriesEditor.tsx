"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { FormBuilder } from "@/components/admin/FormBuilder";
import { Card, btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { saveCategories } from "../actions";

export function CategoriesEditor({ initial }: { initial: Record<string, unknown>[] }) {
  const [value, setValue] = useState<Record<string, unknown>>({ items: initial });
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Card title="Categories" actions={
      <button type="button" disabled={pending} className={btn("primary", "sm")} onClick={() => start(async () => {
        const r = await saveCategories(value.items);
        toast(r.ok ? r.message ?? "Saved" : r.error, r.ok ? "success" : "error");
        if (r.ok) router.refresh();
      })}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save</button>
    }>
      <FormBuilder
        fields={[{ name: "items", label: "Categories (removing one un-categorises its posts)", type: "list", itemLabel: "Category", fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "slug", label: "Slug (auto if empty)", type: "text" },
          { name: "description", label: "Description", type: "textarea" },
        ] }]}
        value={value}
        onChange={setValue}
      />
    </Card>
  );
}
