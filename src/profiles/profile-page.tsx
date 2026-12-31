"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { api } from "@/api/client";
import { ConcertCard } from "@/concerts/card";
import { WORDS } from "@/opportunities/draft";
import { KINDS } from "@/shell/kinds";
import { useMe } from "@/shell/me";
import { PostCard } from "@/social/post";
import { FollowButton } from "@/social/reactions";
import { Avatar } from "@/ui/avatar";
import { Button, ButtonLink } from "@/ui/button";
import { Load } from "@/ui/load";
import { MapLink } from "@/ui/map-link";
import { More } from "@/ui/more";
import { useTitle } from "@/ui/title";
import { closes } from "@/ui/when";
import { countryName } from "./countries";
import type { Profile } from "./draft";
import { NameOf, Person } from "./names";
import { Videos } from "./videos";

export function ProfilePage() {
  const { handle } = useParams<{ handle: string }>();
  const profile = useQuery({
    queryKey: ["profile-page", handle],
    queryFn: ({ signal }) =>
      api("get", "/v1/profiles/by-handle/{handle}", {
        path: { handle },
        signal,
      }),
  });
  return (
    <Load query={profile} what="the profile">
      {(data) => <Shown key={data.id} profile={data} />}
    </Load>
  );
}

function Shown({ profile }: { profile: Profile }) {
  const me = useMe();
  const isActing = me.state === "signed-in" && me.acting?.id === profile.id;
  const { musician, band, jampad, venue } = profile;
  useTitle(profile.display_name);
  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col items-start gap-6 border-2 border-ink bg-card p-6 sm:flex-row sm:p-8">
        <Avatar
          name={profile.display_name}
          url={profile.avatar_url}
          size="large"
        />
        <div className="flex min-w-0 flex-col items-start gap-3">
          <div>
            <h1 className="text-4xl sm:text-6xl">{profile.display_name}</h1>
            <p className="mt-2 text-soft">
              @{profile.handle} · {KINDS[profile.type].name} · {profile.city},{" "}
              {countryName(profile.country)}
            </p>
          </div>
          {profile.status === "inactive" && (
            <p className="font-medium">This band has no members any more.</p>
          )}
          {profile.bio && (
            <p className="max-w-2xl whitespace-pre-line">{profile.bio}</p>
          )}
          <Facts profile={profile} />
          <div className="flex flex-wrap items-center gap-4">
            {!isActing && <FollowButton kind="profile" id={profile.id} />}
            {profile.can_edit && (
              <ButtonLink href={`/you/${profile.id}`}>Edit</ButtonLink>
            )}
          </div>
        </div>
      </header>
      {band && <Members band={profile.id} showsPast={band.show_past_members} />}
      {(band || venue) && <Concerts profile={profile} />}
      {(band || musician) && <Open profile={profile} />}
      {musician && <Videos musician={profile.id} />}
      {jampad && <Rates jampad={jampad} />}
      <Posts profile={profile} />
    </div>
  );
}

function Tags({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="sr-only">{label}</h2>
      <ul className="flex flex-wrap gap-2">{children}</ul>
    </div>
  );
}

function Facts({ profile }: { profile: Profile }) {
  const { musician, band, venue } = profile;
  const years = musician?.experience_years;
  return (
    <>
      {musician && musician.instruments.length > 0 && (
        <Tags label="Instruments">
          {musician.instruments.map(({ instrument, skill_level }) => (
            <li
              key={instrument.id}
              className="border-2 border-ink bg-mustard px-3 py-1"
            >
              <span className="font-medium">{instrument.name}</span>,{" "}
              {skill_level}
            </li>
          ))}
        </Tags>
      )}
      {profile.genres.length > 0 && (
        <Tags label="Genres">
          {profile.genres.map((one) => (
            <li key={one.id} className="border-2 border-ink px-3 py-1">
              {one.name}
            </li>
          ))}
        </Tags>
      )}
      {typeof years === "number" && (
        <p>
          {years === 0
            ? "Just started"
            : `${years} ${years === 1 ? "year" : "years"} of playing`}
        </p>
      )}
      {band?.formed_on && (
        <p>
          Together since{" "}
          {new Intl.DateTimeFormat("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(band.formed_on))}
        </p>
      )}
      {venue && (
        <p>
          {venue.address} · <MapLink lat={venue.lat} lng={venue.lng} />
          {venue.capacity &&
            ` · Room for ${venue.capacity.toLocaleString("en")}`}
        </p>
      )}
    </>
  );
}

function Rates({ jampad }: { jampad: NonNullable<Profile["jampad"]> }) {
  const rate = jampad.hourly_rate;
  return (
    <section>
      <h2 className="mb-3 text-2xl">The room</h2>
      <p>
        {jampad.address ?? jampad.area}
        {jampad.address && (
          <>
            {`, ${jampad.area} · `}
            <MapLink lat={jampad.lat} lng={jampad.lng} />
          </>
        )}
      </p>
      {!jampad.address && (
        <p className="text-soft text-sm">
          The owner gives you the exact address.
        </p>
      )}
      {!jampad.is_address_public && jampad.address && (
        <p className="text-soft text-sm">
          Only you see the address. Others see the area.
        </p>
      )}
      {rate && (
        <p>
          {new Intl.NumberFormat("en", {
            style: "currency",
            currency: rate.currency,
            trailingZeroDisplay: "stripIfInteger",
          }).format(Number(rate.amount))}{" "}
          an hour
        </p>
      )}
      {jampad.capacity && (
        <p>Room for {jampad.capacity.toLocaleString("en")}</p>
      )}
    </section>
  );
}

function Members({ band, showsPast }: { band: string; showsPast: boolean }) {
  return (
    <section>
      <h2 className="mb-4 text-2xl">Members</h2>
      <MemberList band={band} state="active" />
      {showsPast && (
        <>
          <h3 className="mt-6 mb-3 font-medium">They played here before</h3>
          <MemberList band={band} state="past" />
        </>
      )}
    </section>
  );
}

function MemberList({
  band,
  state,
}: {
  band: string;
  state: "active" | "past";
}) {
  const members = useInfiniteQuery({
    queryKey: ["members", band, state],
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/bands/{band_id}/members", {
        path: { band_id: band },
        query: { state, cursor: pageParam },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });
  const all = members.data?.pages.flatMap((page) => page.items);
  if (members.isError && !all) return <Failed again={members.refetch} />;
  return (
    <>
      {all?.length === 0 && <p className="text-soft">Nobody.</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {all?.map((one) => (
          <li key={`${one.musician.id} ${one.joined_at}`} className="min-w-0">
            <Person profile={one.musician}>
              {[
                one.instruments.map((each) => each.name).join(", "),
                state === "active" && one.is_admin && "admin",
              ]
                .filter(Boolean)
                .join(" · ")}
            </Person>
          </li>
        ))}
      </ul>
      <Pages list={members} />
    </>
  );
}

function Concerts({ profile }: { profile: Profile }) {
  return (
    <>
      <ConcertList profile={profile} when="upcoming" />
      <ConcertList profile={profile} when="past" />
    </>
  );
}

function ConcertList({
  profile,
  when,
}: {
  profile: Profile;
  when: "upcoming" | "past";
}) {
  const isVenue = profile.type === "venue";
  const concerts = useInfiniteQuery({
    queryKey: ["concerts", profile.id, when],
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/concerts", {
        query: {
          ...(isVenue ? { venue_id: profile.id } : { band_id: profile.id }),
          when,
          cursor: pageParam,
          limit: 6,
        },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });
  const all = concerts.data?.pages.flatMap((page) => page.items);
  const mayAdd = isVenue && profile.can_edit && when === "upcoming";
  if (concerts.isError && !all) return <Failed again={concerts.refetch} />;
  if (!all?.length && !mayAdd) return null;
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">
          {when === "upcoming" ? "Coming up" : "Before"}
        </h2>
        {mayAdd && (
          <ButtonLink href="/concerts/new">Announce a concert</ButtonLink>
        )}
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {all?.map((one) => (
          <li key={one.id} className="min-w-0">
            <ConcertCard concert={one}>
              {isVenue ? (
                one.performer_band_ids.map((band, index) => (
                  <span key={band}>
                    {index > 0 && ", "}
                    <NameOf id={band} />
                  </span>
                ))
              ) : (
                <>
                  at <NameOf id={one.venue_id} />
                </>
              )}
            </ConcertCard>
          </li>
        ))}
      </ul>
      <Pages list={concerts} />
    </section>
  );
}

/** Open auditions of a band, or open jams of a musician. */
function Open({ profile }: { profile: Profile }) {
  const list = useInfiniteQuery({
    queryKey: ["opportunities", profile.id],
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/opportunities", {
        query: {
          author_profile_id: profile.id,
          state: "open",
          cursor: pageParam,
          limit: 6,
        },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });
  const all = list.data?.pages.flatMap((page) => page.items);
  const type = profile.type === "band" ? "audition" : "jam";
  if (list.isError && !all) return <Failed again={list.refetch} />;
  if (!all?.length && !profile.can_edit) return null;
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">
          {type === "audition" ? "Auditions" : "Jams"}
        </h2>
        {profile.can_edit && (
          <ButtonLink href={`${WORDS[type].path}/new`}>
            {WORDS[type].heading}
          </ButtonLink>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {all?.map((one) => (
          <li key={one.id} className="border-2 border-ink bg-card p-4">
            <h3 className="font-loud text-xl">
              <Link
                href={`${WORDS[one.type].path}/${one.id}`}
                className="underline-offset-4 hover:underline"
              >
                {one.title}
              </Link>
            </h3>
            <p className="text-soft text-sm">{closes(one.closes_at)}</p>
          </li>
        ))}
      </ul>
      <Pages list={list} />
    </section>
  );
}

function Posts({ profile }: { profile: Profile }) {
  const posts = useInfiniteQuery({
    queryKey: ["posts", profile.id],
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/posts", {
        query: { author_profile_id: profile.id, cursor: pageParam, limit: 10 },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });
  const all = posts.data?.pages.flatMap((page) => page.items);
  if (posts.isError && !all) return <Failed again={posts.refetch} />;
  return (
    <section>
      <h2 className="mb-4 text-2xl">Posts</h2>
      {all?.length === 0 && <p className="text-soft">Nothing yet.</p>}
      <div className="flex max-w-2xl flex-col gap-6">
        {all?.map((one) => (
          <PostCard key={one.id} post={one} author={profile} />
        ))}
      </div>
      <Pages list={posts} />
    </section>
  );
}

function Pages({
  list,
}: {
  list: {
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: () => unknown;
  };
}) {
  return (
    <More
      has={list.hasNextPage}
      loading={list.isFetchingNextPage}
      failed={list.isFetchNextPageError}
      load={list.fetchNextPage}
    />
  );
}

/** One part of the page did not load. The others are still worth showing. */
function Failed({ again }: { again: () => unknown }) {
  return (
    <p role="alert" className="flex flex-wrap items-center gap-3">
      This part can’t be loaded right now.{" "}
      <Button onClick={() => again()}>Try again</Button>
    </p>
  );
}
