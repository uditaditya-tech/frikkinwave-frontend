"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { type Answer, api } from "@/api/client";
import { sessionToken, watchSession } from "@/api/session";

export type Mine = Answer<"/v1/me/profiles", "get">["items"][number];
const ACTING = "acting_profile";

/** undefined: not known yet, because the page was built before anybody asked for it. */
function useSession(): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(
    watchSession,
    () => sessionToken() ?? null,
    () => undefined,
  );
}

/** Forgets everything when somebody else signs in, so nobody sees another person's data. */
export function useForgetting(): void {
  const session = useSession();
  const before = useRef(session);
  const queries = useQueryClient();
  useEffect(() => {
    if (before.current !== undefined && before.current !== session)
      queries.clear();
    before.current = session;
  }, [session, queries]);
}

const watchers = new Set<() => void>();

function watchActing(changed: () => void): () => void {
  watchers.add(changed);
  window.addEventListener("storage", changed);
  return () => {
    watchers.delete(changed);
    window.removeEventListener("storage", changed);
  };
}

/** From now on, in every tab, the person acts as this profile. */
export function actAs(id: string): void {
  localStorage.setItem(ACTING, id);
  for (const changed of watchers) changed();
}

type Me =
  | { state: "unknown" }
  | { state: "visitor" }
  | { state: "failed"; again: () => void }
  | { state: "signed-in"; profiles: Mine[]; acting: Mine | undefined };

/** Who is here, which profiles they run, and which one they act as. */
export function useMe(): Me {
  const session = useSession();
  const chosen = useSyncExternalStore(
    watchActing,
    () => localStorage.getItem(ACTING),
    () => null,
  );
  const { data, isError, refetch } = useQuery({
    queryKey: ["my-profiles"],
    queryFn: ({ signal }) => api("get", "/v1/me/profiles", { signal }),
    enabled: Boolean(session),
  });
  if (session === undefined) return { state: "unknown" };
  if (session === null) return { state: "visitor" };
  if (data) {
    const profiles = data.items;
    // The one chosen may be gone: another admin can remove you from a band.
    const acting = profiles.find((one) => one.id === chosen) ?? profiles[0];
    return { state: "signed-in", profiles, acting };
  }
  return isError ? { state: "failed", again: refetch } : { state: "unknown" };
}
