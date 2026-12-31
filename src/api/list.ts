"use client";

import { type QueryKey, useInfiniteQuery } from "@tanstack/react-query";

/** A list of the API that comes page by page. `ask` gets the cursor of the page. */
export function useList<
  P extends { items: unknown[]; next_cursor: string | null },
>(
  queryKey: QueryKey,
  ask: (cursor: string | undefined, signal: AbortSignal) => Promise<P>,
  enabled = true,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => ask(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    enabled,
  });
  const pages = query.data?.pages;
  const all = pages?.flatMap((page) => page.items) as P["items"] | undefined;
  return { pages, all, query };
}
