import type { Answer } from "@/api/client";
import type { Summary } from "@/profiles/names";
import { fromLocal, HERE, toLocal } from "@/ui/when";

export type Concert = Answer<"/v1/concerts/{concert_id}", "get">;
export type Draft = {
  title: string;
  description: string;
  starts: string;
  zone: string;
  bands: Pick<Summary, "id" | "display_name">[];
  share: boolean;
};

export const BLANK: Draft = {
  title: "",
  description: "",
  starts: "",
  zone: HERE,
  bands: [],
  share: true,
};

export function fromConcert(concert: Concert, bands: Draft["bands"]): Draft {
  return {
    title: concert.title,
    description: concert.description,
    starts: toLocal(concert.starts_at, concert.time_zone),
    zone: concert.time_zone,
    bands,
    share: true,
  };
}

export function check(draft: Draft): Partial<Record<keyof Draft, string>> {
  const wrong: Partial<Record<keyof Draft, string>> = {};
  if (!draft.title.trim()) wrong.title = "A name is needed";
  if (!draft.starts) wrong.starts = "When does it start?";
  else if (Date.parse(fromLocal(draft.starts, draft.zone)) <= Date.now()) {
    wrong.starts = "That is already over";
  }
  return wrong;
}

export function toBody(draft: Draft) {
  return {
    title: draft.title,
    description: draft.description,
    starts_at: fromLocal(draft.starts, draft.zone),
    time_zone: draft.zone,
    performer_band_ids: draft.bands.map((one) => one.id),
  };
}
