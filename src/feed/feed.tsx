"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { Mine } from "@/shell/me";
import { Button, ButtonLink } from "@/ui/button";
import { More } from "@/ui/more";
import { Loading, Notice } from "@/ui/notice";
import { FeedItem, knows } from "./item";

export function Feed({ acting }: { acting: Mine }) {
  const queries = useQueryClient();
  const key = ["feed", acting.id];
  const feed = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/feed", {
        query: { cursor: pageParam },
        acting: acting.id,
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    // The API keeps the order for as long as somebody scrolls. Loading everything again
    // under their eyes would throw that away, so they ask for it.
    staleTime: Number.POSITIVE_INFINITY,
  });
  const pages = feed.data?.pages;
  // An old cursor may bring an item a second time.
  const items = [
    ...new Map(
      pages?.flatMap((page) => page.items).map((one) => [one.id, one]),
    ).values(),
  ].filter(knows);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl">What’s on</h1>
        <Button
          onClick={() => queries.resetQueries({ queryKey: key })}
          busy={feed.isFetching}
        >
          Look again
        </Button>
      </div>
      {feed.isPending && <Loading what="your feed" />}
      {feed.isError && !pages && (
        <Notice>
          <p className="mb-3">Your feed can’t be loaded right now.</p>
          <Button onClick={() => feed.refetch()}>Try again</Button>
        </Notice>
      )}
      {pages?.some((page) => page.partial) && (
        <Notice>
          Some things are missing, because a part of Frikkinwave is slow right
          now.
        </Notice>
      )}
      {pages && items.length === 0 && !feed.hasNextPage && (
        <div className="flex flex-col items-start gap-4 border-2 border-ink bg-card p-6">
          <p>
            Nothing here yet. Follow some bands, musicians and venues, and their
            news comes here.
          </p>
          <ButtonLink href="/search" kind="loud">
            Find somebody
          </ButtonLink>
        </div>
      )}
      <ul className="flex flex-col gap-6">
        {items.map((one) => (
          <li key={one.id}>
            <FeedItem item={one} />
          </li>
        ))}
      </ul>
      <More
        has={feed.hasNextPage}
        loading={feed.isFetchingNextPage}
        failed={feed.isFetchNextPageError}
        load={feed.fetchNextPage}
      />
    </div>
  );
}
