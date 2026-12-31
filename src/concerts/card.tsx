"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { concertTime, zoneNote } from "@/ui/when";

/** What the feed, lists and search know about a concert. */
export type Shown = {
  id: string;
  title: string;
  starts_at: string;
  time_zone: string;
  status: "scheduled" | "cancelled";
};

/** The poster of a concert: when it is comes first and loudest. */
export function ConcertCard({
  concert,
  children,
}: {
  concert: Shown;
  children?: ReactNode;
}) {
  const isOff = concert.status === "cancelled";
  const note = zoneNote(concert.time_zone);
  return (
    <div
      className={`border-2 border-ink p-5 ${isOff ? "bg-line" : "bg-mustard"}`}
    >
      <p className="font-medium">
        {isOff ? (
          "Cancelled"
        ) : (
          <time dateTime={concert.starts_at}>
            {concertTime(concert.starts_at, concert.time_zone)}
            {note && <span className="font-normal"> ({note})</span>}
          </time>
        )}
      </p>
      <h3
        className={`font-loud text-3xl leading-tight ${isOff ? "line-through" : ""}`}
      >
        <Link
          href={`/concerts/${concert.id}`}
          className="underline-offset-4 hover:underline"
        >
          {concert.title}
        </Link>
      </h3>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
