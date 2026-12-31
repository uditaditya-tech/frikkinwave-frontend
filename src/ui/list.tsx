"use client";

import type { ReactNode } from "react";
import { Button } from "./button";
import { More } from "./more";
import { Loading, Notice } from "./notice";

/** A list that is loading, empty, broken, or there. With a title it is a section. */
export function List<T>({
  list: { all, query },
  what,
  title,
  empty,
  className = "flex flex-col gap-3",
  children,
}: {
  list: {
    all: T[] | undefined;
    query: {
      isError: boolean;
      hasNextPage: boolean;
      isFetchingNextPage: boolean;
      isFetchNextPageError: boolean;
      refetch: () => unknown;
      fetchNextPage: () => unknown;
    };
  };
  what: string;
  title?: string;
  /** Without these words, an empty list is not there at all. */
  empty?: ReactNode;
  className?: string;
  children: (item: T) => ReactNode;
}) {
  if (!all && query.isError) {
    return (
      <Notice>
        <p className="mb-3">This can’t be loaded right now.</p>
        <Button onClick={() => query.refetch()}>Try again</Button>
      </Notice>
    );
  }
  if (!all) return title ? null : <Loading what={what} />;
  const isEmpty = all.length === 0 && !query.hasNextPage;
  if (isEmpty && !empty) return null;
  const list = (
    <>
      {isEmpty && <p className="text-soft">{empty}</p>}
      {all.length > 0 && <ul className={className}>{all.map(children)}</ul>}
      <More
        has={query.hasNextPage}
        loading={query.isFetchingNextPage}
        failed={query.isFetchNextPageError}
        load={query.fetchNextPage}
      />
    </>
  );
  if (!title) return list;
  return (
    <section aria-label={title}>
      <h2 className="mb-4 text-2xl">{title}</h2>
      {list}
    </section>
  );
}
