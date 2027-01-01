import { useSyncExternalStore } from "react";
import { API } from "@/config";

// The servers are switched off most of the time. Then nobody answers at all: requests wait
// until they give up. So a page asks one small question first, and again after a failure.
const PATIENCE = 5_000;

/** "off": nothing has answered since the page was opened. "lost": it did before. */
export type Reach = "on" | "off" | "lost";

let reach: Reach = "on";
let hasAnswered = false;
const listeners = new Set<() => void>();

function become(next: Reach): void {
  if (next === reach) return;
  reach = next;
  for (const changed of listeners) changed();
}

/** Something came back from the API, whatever it said. */
export function answered(): void {
  hasAnswered = true;
  become("on");
}

/** A list that is always there, the same for everybody, and cheap. */
async function ask(): Promise<boolean> {
  try {
    await fetch(`${API}/v1/genres`, {
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(PATIENCE),
    });
    return true;
  } catch {
    return false;
  }
}

let looking: Promise<void> | undefined;

/** Once for everybody who wonders. Two failures in a row count, a single one may be bad luck. */
export function look(): Promise<void> {
  looking ??= (async () => {
    if ((await ask()) || (await ask())) answered();
    // Without a network, it is not our servers that are missing.
    else if (navigator.onLine) become(hasAnswered ? "lost" : "off");
  })().finally(() => {
    looking = undefined;
  });
  return looking;
}

export function isUnknown(): boolean {
  return !hasAnswered;
}

export function useReach(): Reach {
  return useSyncExternalStore(
    (changed) => {
      listeners.add(changed);
      return () => listeners.delete(changed);
    },
    () => reach,
    () => "on",
  );
}
