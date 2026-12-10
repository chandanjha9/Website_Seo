"use client";

import { useSearchParams } from "next/navigation";
import { ContactForm } from "@/components/forms/ContactForm";

/** Reads ?website= (from the hero URL box) and pre-fills the project form. */
export function PrefilledProjectForm(props: Omit<Parameters<typeof ContactForm>[0], "defaultWebsite">) {
  const website = (useSearchParams().get("website") ?? "").slice(0, 300);
  return <ContactForm {...props} defaultWebsite={website} />;
}
