"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Refused } from "@/api/client";
import { Button } from "./button";
import { Loading, Notice } from "./notice";

/** What a page about one thing shows until it has it, and when it never gets it. */
export function Load<T>({
  query,
  what,
  children,
}: {
  query: UseQueryResult<T>;
  what: string;
  children: (data: T) => ReactNode;
}) {
  const { data, error, refetch } = query;
  // First: a page that is gone is gone, even if it was shown a moment ago.
  if (error instanceof Refused && [400, 404].includes(error.status)) notFound();
  if (data !== undefined) return children(data);
  if (error) {
    return (
      <Notice>
        <p className="mb-3">This can’t be loaded right now.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </Notice>
    );
  }
  return <Loading what={what} />;
}
