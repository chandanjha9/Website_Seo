"use client";

import { EntityForm } from "@/components/admin/EntityForm";
import type { Field } from "@/lib/admin/fields";
import { deleteClient, saveClient } from "../actions";

export function ClientForm({ id, initial, staff, canEdit, canDelete }: { id: string | null; initial: Record<string, unknown>; staff: { value: string; label: string }[]; canEdit: boolean; canDelete: boolean }) {
  const fields: Field[] = [
    { name: "name", label: "Client name", type: "text", required: true },
    { name: "company", label: "Company", type: "text" },
    { name: "email", label: "Email", type: "text" },
    { name: "phone", label: "Phone", type: "text" },
    { name: "website_url", label: "Website URL", type: "url" },
    { name: "status", label: "Status", type: "select", options: ["lead", "active", "paused", "completed", "churned"].map((s) => ({ value: s, label: s })) },
    { name: "assigned_to", label: "Account manager", type: "select", options: [{ value: "", label: "— Unassigned —" }, ...staff] },
    { name: "services", label: "Services", type: "strings" },
    { name: "project_details", label: "Project details", type: "textarea" },
    { name: "notes", label: "Internal notes", type: "textarea" },
  ];
  if (!canEdit) return <fieldset disabled><EntityForm fields={fields} initial={initial} backHref="/admin/clients" save={async () => ({ ok: false, error: "Read-only" })} /></fieldset>;
  return <EntityForm fields={fields} initial={initial} backHref="/admin/clients" save={(v) => saveClient(id, v)} remove={id && canDelete ? () => deleteClient(id) : undefined} deleteConfirm="Delete this client permanently? Linked inquiries are kept." />;
}
