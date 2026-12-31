"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { keepSession, refreshSession } from "@/api/session";
import { API } from "@/config";
import { ALERTS } from "./queries";

/** The newest alert the stream told us about. Copies of the database can be behind it. */
let newest = 0;
export function newestSeen(): number | undefined {
  return newest || undefined;
}

function isMine(hint: string): number {
  const { seq } = JSON.parse(hint) as { seq?: unknown };
  return typeof seq === "number" ? seq : 0;
}

/** Listens for hints that something is new, and stops when told to. */
function listen(queries: QueryClient): () => void {
  let source: EventSource | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let isOver = false;

  const look = () => queries.invalidateQueries({ queryKey: ALERTS });

  function again() {
    source?.close();
    if (isOver) return;
    // Everybody loses the connection at the same moment. They should not come back together.
    const wait =
      Math.min(30_000, 1000 * 2 ** failures++) * (0.5 + Math.random() / 2);
    timer = setTimeout(open, wait);
  }

  async function open() {
    await keepSession();
    if (isOver) return;
    source = new EventSource(`${API}/v1/live`, { withCredentials: true });
    source.onopen = () => {
      failures = 0;
      look(); // whatever came while nobody listened
    };
    source.addEventListener("notification", (event) => {
      newest = Math.max(newest, isMine((event as MessageEvent<string>).data));
      look();
    });
    source.onerror = async () => {
      // The browser tries again by itself, unless the answer was no: the access token is over.
      if (source?.readyState !== EventSource.CLOSED) return;
      if (failures > 0) await refreshSession();
      again();
    };
  }

  open();
  return () => {
    isOver = true;
    clearTimeout(timer);
    source?.close();
  };
}

/**
 * Keeps the alerts up to date while the page can be seen. A hidden tab listens to nothing:
 * browsers allow few connections, and it catches up as soon as somebody looks at it.
 */
export function useLive(): void {
  const queries = useQueryClient();
  useEffect(() => {
    newest = 0;
    let stop: (() => void) | undefined;
    const follow = () => {
      if (document.visibilityState === "visible") stop ??= listen(queries);
      else {
        stop?.();
        stop = undefined;
      }
    };
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => {
      document.removeEventListener("visibilitychange", follow);
      stop?.();
    };
  }, [queries]);
}
