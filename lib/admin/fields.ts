/** Field schema used by the generic admin FormBuilder. Pure data, so it can be shared server/client. */
export type Field =
  | { name: string; label: string; type: "text" | "textarea" | "url" | "number" | "html" | "color" | "datetime" | "icon"; help?: string; placeholder?: string; required?: boolean; /** textarea only: allow [text](/page) internal links (the public renderer must support them). */ links?: boolean }
  | { name: string; label: string; type: "boolean"; help?: string }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; help?: string }
  | { name: string; label: string; type: "image"; help?: string }
  | { name: string; label: string; type: "cta"; help?: string }
  | { name: string; label: string; type: "strings"; help?: string; placeholder?: string }
  | { name: string; label: string; type: "list"; fields: Field[]; itemLabel?: string; help?: string }
  | { name: string; label: string; type: "group"; fields: Field[]; help?: string };

export const CTA_VARIANTS = [
  { value: "primary", label: "Primary (orange)" },
  { value: "secondary", label: "Secondary (amber)" },
  { value: "outline", label: "Outline" },
  { value: "whatsapp", label: "WhatsApp (green)" },
  { value: "ghost", label: "Text link" },
];

/** Builds an empty value for a field list (used when adding list items / new sections). */
export function emptyValue(fields: Field[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.type === "boolean") out[f.name] = false;
    else if (f.type === "list" || f.type === "strings") out[f.name] = [];
    else if (f.type === "group") out[f.name] = emptyValue(f.fields);
    else if (f.type === "image") out[f.name] = null;
    else if (f.type === "cta") out[f.name] = { label: "", url: "", variant: "primary" };
    else if (f.type === "number") out[f.name] = 0;
    else out[f.name] = "";
  }
  return out;
}
