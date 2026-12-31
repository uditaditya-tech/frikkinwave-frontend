"use client";

import Link from "next/link";
import type { Answer } from "@/api/client";
import { countryName } from "@/profiles/countries";
import { useName } from "@/profiles/names";
import { Avatar } from "@/ui/avatar";
import { Outside } from "@/ui/outside";
import { closes, concertTime, HERE } from "@/ui/when";
import type { Kind } from "./query";

type Result = Answer<"/v1/search", "get">["items"][number];

const ONE: Record<Kind, string> = {
  musician: "Musician",
  band: "Band",
  jampad: "Jam pad",
  venue: "Venue",
  concert: "Concert",
  audition: "Audition",
  jam: "Jam",
  post: "Post",
  news: "News",
};
const PAGES: Partial<Record<Kind, string>> = {
  concert: "/concerts",
  audition: "/auditions",
  jam: "/jams",
  post: "/posts",
};

export function ResultCard({ result }: { result: Result }) {
  const page = PAGES[result.kind];
  const isProfile = ["musician", "band", "jampad", "venue"].includes(
    result.kind,
  );
  const profile = useName(isProfile ? result.id : undefined); // for the handle
  const href = page
    ? `${page}/${result.id}`
    : profile
      ? `/@${profile.handle}`
      : undefined;
  const title =
    result.title ||
    (result.author ? `Post by ${result.author.display_name}` : "Post");
  const facts = [
    ONE[result.kind],
    result.kind !== "post" && result.author?.display_name,
    // Search does not know the time zone of the place, so this is the reader's own time.
    result.starts_at && `${concertTime(result.starts_at, HERE)} your time`,
    result.closes_at && closes(result.closes_at),
    result.city &&
      `${result.city}${result.country ? `, ${countryName(result.country)}` : ""}`,
  ].filter(Boolean);
  return (
    <article className="flex gap-4 border-2 border-ink bg-card p-4">
      {(isProfile || result.image_url) && (
        <Avatar name={title} url={result.image_url} size="medium" />
      )}
      <div className="min-w-0">
        <h2 className="text-xl">
          {result.news_url ? (
            <Outside href={result.news_url}>{title}</Outside>
          ) : href ? (
            <Link href={href} className="underline-offset-4 hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        <p className="text-soft text-sm">{facts.join(" · ")}</p>
        {result.snippet && (
          <p className="mt-1 line-clamp-2">{result.snippet}</p>
        )}
      </div>
    </article>
  );
}
