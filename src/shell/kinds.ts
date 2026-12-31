import type { Mine } from "./me";

export const KINDS: Record<Mine["type"], { name: string; about: string }> = {
  musician: { name: "Musician", about: "You, with the instruments you play" },
  band: { name: "Band", about: "Run by its admins together" },
  jampad: { name: "Jam pad", about: "A room where people rehearse" },
  venue: { name: "Venue", about: "A place that puts on concerts" },
};
