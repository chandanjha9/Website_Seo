"use client";

import { EntityForm } from "@/components/admin/EntityForm";
import { OFFER_FIELDS } from "../fields";
import { deleteOffer, saveOffer } from "../actions";

export function OfferForm({ id, initial }: { id: string | null; initial: Record<string, unknown> }) {
  return <EntityForm fields={OFFER_FIELDS} initial={initial} backHref="/admin/offers" save={(v) => saveOffer(id, v)} remove={id ? () => deleteOffer(id) : undefined} />;
}
