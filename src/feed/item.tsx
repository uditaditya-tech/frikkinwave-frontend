"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Answer } from "@/api/client";
import { ConcertCard } from "@/concerts/card";
import { WORDS } from "@/opportunities/draft";
import { countryName } from "@/profiles/countries";
import { ProfileLink, type Summary } from "@/profiles/names";
import { Video } from "@/profiles/videos";
import { KINDS } from "@/shell/kinds";
import { PostCard } from "@/social/post";
import { Reactions } from "@/social/reactions";
import { Avatar } from "@/ui/avatar";
import { Outside } from "@/ui/outside";
import { ago, closes } from "@/ui/when";

export type Item = Answer<"/v1/feed", "get">["items"][number];

/** The API may learn new kinds of news before this site does. Those are left out. */
export function knows(item: Item): boolean {
  if (item.type === "profile_created") return item.actor !== null;
  return Boolean(item[item.type]);
}

function Line({
  item,
  actor,
  children,
}: {
  item: Item;
  actor: Summary;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={actor.display_name} url={actor.avatar_url} size="small" />
      <p className="min-w-0">
        {children}
        <span className="block text-soft text-sm">
          {ago(item.occurred_at)}
          {item.reason === "nearby" && ` · suggested, from ${actor.city}`}
        </span>
      </p>
    </div>
  );
}

const BOX = "flex flex-col gap-4 border-2 border-ink bg-card p-4";

export function FeedItem({ item }: { item: Item }) {
  if (item.news) return <News item={item} news={item.news} />;
  const { actor } = item;
  if (!actor) return null;

  if (item.post)
    return <PostCard post={item.post} author={actor} seed={item.engagement} />;

  const concert = item.concert ?? item.concert_reminder;
  if (concert) {
    return (
      <article className={BOX}>
        <Line item={item} actor={actor}>
          <ProfileLink profile={actor} />{" "}
          {item.concert_reminder
            ? "reminds you of a concert"
            : "announced a concert"}
        </Line>
        <ConcertCard concert={{ ...concert, id: concert.concert_id }}>
          {concert.performers.map((one, index) => (
            <span key={one.id}>
              {index > 0 && ", "}
              <ProfileLink profile={one} />
            </span>
          ))}
        </ConcertCard>
        <Reactions
          kind="concert"
          id={concert.concert_id}
          seed={item.engagement}
        />
      </article>
    );
  }

  const opportunity = item.audition ?? item.jam;
  if (opportunity) {
    const type = item.audition ? "audition" : "jam";
    return (
      <article className={BOX}>
        <Line item={item} actor={actor}>
          <ProfileLink profile={actor} />{" "}
          {type === "audition" ? "is holding an audition" : "wants to jam"}
        </Line>
        <div>
          <h3 className="font-loud text-2xl">
            <Link
              href={`${WORDS[type].path}/${opportunity.opportunity_id}`}
              className="underline-offset-4 hover:underline"
            >
              {opportunity.title}
            </Link>
          </h3>
          <p className="font-medium text-red-dark text-sm">
            {closes(opportunity.closes_at)}
          </p>
        </div>
      </article>
    );
  }

  if (item.video) {
    return (
      <article className={BOX}>
        <Line item={item} actor={actor}>
          <ProfileLink profile={actor} /> shared a video
        </Line>
        <Video video={item.video} />
      </article>
    );
  }

  if (item.member_joined) {
    return (
      <article className={BOX}>
        <Line item={item} actor={actor}>
          <ProfileLink profile={item.member_joined.musician} /> joined{" "}
          <ProfileLink profile={actor} />
        </Line>
      </article>
    );
  }

  return (
    <article className={BOX}>
      <Line item={item} actor={actor}>
        <ProfileLink profile={actor} /> is new here:{" "}
        {KINDS[actor.type].name.toLowerCase()} from {actor.city},{" "}
        {countryName(actor.country)}
      </Line>
    </article>
  );
}

/** Only the headline, and where to read it. Never the text of others. */
function News({ item, news }: { item: Item; news: NonNullable<Item["news"]> }) {
  return (
    <article className="border-ink border-y-2 py-4">
      <p className="text-soft text-sm">Music news · {ago(item.occurred_at)}</p>
      <h3 className="my-1 font-medium text-xl">{news.headline}</h3>
      <p className="text-sm">
        Read it at{" "}
        {news.sources.map((one, index) => (
          <span key={one.url}>
            {index > 0 && ", "}
            <Outside href={one.url}>{one.name}</Outside>
          </span>
        ))}
      </p>
      <Reactions kind="news_story" id={news.story_id} seed={item.engagement} />
    </article>
  );
}
