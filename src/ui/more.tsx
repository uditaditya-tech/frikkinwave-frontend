"use client";

import { useEffect, useRef } from "react";
import { Button } from "./button";

/** Loads the next page when it comes into view. The button is for keyboards and failures. */
export function More({
  has,
  loading,
  failed,
  load,
}: {
  has: boolean;
  loading: boolean;
  failed: boolean;
  load: () => void;
}) {
  const end = useRef<HTMLDivElement>(null);
  const isReady = has && !loading && !failed;
  const next = useRef(load);
  useEffect(() => {
    next.current = load;
  });
  useEffect(() => {
    if (!isReady || !end.current) return;
    const watcher = new IntersectionObserver(
      ([one]) => one.isIntersecting && next.current(),
      { rootMargin: "600px" },
    );
    watcher.observe(end.current);
    return () => watcher.disconnect();
  }, [isReady]);

  if (!has) return null;
  return (
    <div ref={end} className="flex flex-col items-center gap-2 py-4">
      {failed && <p role="alert">The next ones could not be loaded.</p>}
      <Button onClick={load} busy={loading}>
        {loading ? "Loading …" : failed ? "Try again" : "Show more"}
      </Button>
    </div>
  );
}
