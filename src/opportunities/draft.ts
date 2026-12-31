import type { Answer } from "@/api/client";
import type { Summary } from "@/profiles/names";
import { HERE, toLocal } from "@/ui/when";

export type Opportunity = Answer<"/v1/opportunities/{opportunity_id}", "get">;
export type Type = Opportunity["type"];
export type Draft = {
  title: string;
  description: string;
  /** The last day on which people can answer. */
  until: string;
  place: Pick<Summary, "id" | "display_name"> | null;
  share: boolean;
};

const DAY = 86_400_000;
const MOST_DAYS = 90;

function dayFrom(now: number, days: number): string {
  return toLocal(new Date(now + days * DAY).toISOString(), HERE).slice(0, 10);
}

export function blank(): Draft {
  return {
    title: "",
    description: "",
    until: dayFrom(Date.now(), 14),
    place: null,
    share: true,
  };
}

export function limits(posted = Date.now()): { min: string; max: string } {
  return { min: dayFrom(Date.now(), 0), max: dayFrom(posted, MOST_DAYS - 1) };
}

export function fromOpportunity(
  one: Opportunity,
  place: Draft["place"],
): Draft {
  return {
    title: one.title,
    description: one.description,
    until: toLocal(one.closes_at, HERE).slice(0, 10),
    place,
    share: true,
  };
}

export function check(draft: Draft): Partial<Record<keyof Draft, string>> {
  const wrong: Partial<Record<keyof Draft, string>> = {};
  if (!draft.title.trim()) wrong.title = "A title is needed";
  if (!draft.until) wrong.until = "Until which day?";
  else if (Date.parse(closesAt(draft)) <= Date.now())
    wrong.until = "That day is over";
  return wrong;
}

/** The end of that day, for whoever posts it. */
export function closesAt(draft: Draft): string {
  return new Date(`${draft.until}T23:59:00`).toISOString();
}

export const WORDS = {
  audition: {
    path: "/auditions",
    heading: "Post an audition",
    title: "Who are you looking for?",
    about: "What you play, when you rehearse, and what to send you",
    kind: "band",
  },
  jam: {
    path: "/jams",
    heading: "Find people to jam with",
    title: "What do you want to play?",
    about: "When, how well, and what to bring",
    kind: "musician",
  },
} as const;
