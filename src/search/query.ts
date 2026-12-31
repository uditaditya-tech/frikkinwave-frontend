"use client";

import { useSyncExternalStore } from "react";
import type { Answer } from "@/api/client";

type Result = Answer<"/v1/search", "get">["items"][number];
export type Kind = Result["kind"];
export const KINDS: Record<Kind, string> = {
  musician: "Musicians",
  band: "Bands",
  jampad: "Jam pads",
  venue: "Venues",
  concert: "Concerts",
  audition: "Auditions",
  jam: "Jams",
  post: "Posts",
  news: "News",
};

export type Query = {
  q: string;
  kind: Kind | null;
  instruments: string[];
  genres: string[];
  city: string;
  country: string;
};
export const NOTHING: Query = {
  q: "",
  kind: null,
  instruments: [],
  genres: [],
  city: "",
  country: "",
};

// What people search for is nobody's business. After the # it stays in the browser: it can be
// shared and found with the back button, but no server ever sees it in an address.
export function toHash(query: Query): string {
  const out = new URLSearchParams();
  if (query.q.trim()) out.set("q", query.q.trim());
  if (query.kind) out.set("kind", query.kind);
  for (const id of query.instruments) out.append("instrument", id);
  for (const id of query.genres) out.append("genre", id);
  if (query.city.trim()) out.set("city", query.city.trim());
  if (query.country) out.set("country", query.country);
  return `#${out}`;
}

export function fromHash(hash: string): Query {
  const found = new URLSearchParams(hash.replace(/^#/, ""));
  const kind = found.get("kind") ?? "";
  return {
    q: (found.get("q") ?? "").slice(0, 200),
    kind: kind in KINDS ? (kind as Kind) : null,
    instruments: found.getAll("instrument").slice(0, 5),
    genres: found.getAll("genre").slice(0, 5),
    city: (found.get("city") ?? "").slice(0, 100),
    country: found.get("country") ?? "",
  };
}

const watchers = new Set<() => void>();

function watch(changed: () => void): () => void {
  watchers.add(changed);
  window.addEventListener("popstate", changed);
  window.addEventListener("hashchange", changed);
  return () => {
    watchers.delete(changed);
    window.removeEventListener("popstate", changed);
    window.removeEventListener("hashchange", changed);
  };
}

export function useHash(): string {
  return useSyncExternalStore(
    watch,
    () => window.location.hash,
    () => "",
  );
}

export function go(query: Query): void {
  const next = toHash(query);
  if (next === window.location.hash) return;
  window.history.pushState(null, "", next);
  for (const changed of watchers) changed();
}
