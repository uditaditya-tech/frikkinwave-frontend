"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { NameOf, useName } from "@/profiles/names";
import { useProfile } from "@/profiles/queries";
import { useMe } from "@/shell/me";
import { FollowButton, Reactions } from "@/social/reactions";
import { ButtonLink } from "@/ui/button";
import { Confirm } from "@/ui/confirm";
import { Load } from "@/ui/load";
import { MapLink } from "@/ui/map-link";
import { Notice } from "@/ui/notice";
import { useTitle } from "@/ui/title";
import { concertTime, zoneNote } from "@/ui/when";
import type { Concert } from "./draft";

export function useConcert(id: string) {
  return useQuery({
    queryKey: ["concert", id],
    queryFn: ({ signal }) =>
      api("get", "/v1/concerts/{concert_id}", {
        path: { concert_id: id },
        signal,
      }),
  });
}

export function ConcertPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Load query={useConcert(id)} what="the concert">
      {(concert) => <Shown key={id} concert={concert} />}
    </Load>
  );
}

function Shown({ concert }: { concert: Concert }) {
  const venue = useProfile(concert.venue_id).data;
  const isOff = concert.status === "cancelled";
  const note = zoneNote(concert.time_zone);
  useTitle(concert.title);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div
        className={`border-2 border-ink px-6 py-10 sm:px-10 ${isOff ? "bg-line" : "bg-mustard"}`}
      >
        <p className="font-medium text-lg">
          <time dateTime={concert.starts_at}>
            {concertTime(concert.starts_at, concert.time_zone)}
          </time>
          {note && ` (${note})`}
        </p>
        <h1
          className={`my-3 text-5xl sm:text-7xl ${isOff ? "line-through" : ""}`}
        >
          {concert.title}
        </h1>
        <p>
          at <NameOf id={concert.venue_id} />
          {venue && `, ${venue.city}`}
        </p>
      </div>
      {isOff && <Notice>This concert is cancelled.</Notice>}
      {concert.performer_band_ids.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl">On stage</h2>
          <ol className="flex flex-col gap-1 font-loud text-3xl">
            {concert.performer_band_ids.map((band) => (
              <li key={band}>
                <NameOf id={band} />
              </li>
            ))}
          </ol>
        </section>
      )}
      {concert.description && (
        <p className="whitespace-pre-line">{concert.description}</p>
      )}
      {venue?.venue && (
        <p>
          {venue.venue.address} ·{" "}
          <MapLink lat={venue.venue.lat} lng={venue.venue.lng} />
        </p>
      )}
      <Manage concert={concert} />
      <div>
        {!isOff && (
          <>
            <FollowButton kind="concert" id={concert.id} />
            <p className="mt-2 mb-4 text-soft text-sm">
              Followers hear about changes, and are reminded the day before.
            </p>
          </>
        )}
        <Reactions kind="concert" id={concert.id} isPage />
      </div>
    </div>
  );
}

/** For the venue, and for a band on the line-up. Only before it starts. */
function Manage({ concert }: { concert: Concert }) {
  const me = useMe();
  const queries = useQueryClient();
  const acting = me.state === "signed-in" ? me.acting?.id : undefined;
  const isVenue = acting === concert.venue_id;
  const isPlaying =
    acting !== undefined && concert.performer_band_ids.includes(acting);
  const band = useName(isPlaying ? acting : undefined);
  const path = { concert_id: concert.id };
  const ending = useMutation({
    mutationFn: async () => {
      const as = { path, acting: acting as string };
      if (isVenue) await api("post", "/v1/concerts/{concert_id}/cancel", as);
      else await api("post", "/v1/concerts/{concert_id}/withdraw", as);
      await Promise.all([
        queries.invalidateQueries({ queryKey: ["concert", concert.id] }),
        queries.invalidateQueries({ queryKey: ["concerts"] }),
      ]);
    },
  });
  const isOpen =
    concert.status === "scheduled" &&
    Date.parse(concert.starts_at) > Date.now();
  if (!isOpen || !(isVenue || isPlaying)) return null;
  return (
    <div className="flex flex-wrap items-start gap-4 border-ink border-y-2 py-4">
      {isVenue && (
        <ButtonLink href={`/concerts/${concert.id}/edit`}>Edit</ButtonLink>
      )}
      {isVenue ? (
        <Confirm
          label="Cancel the concert"
          question="Cancel this concert for good? Followers and bands are told."
          yes="Yes, cancel it"
          busy={ending.isPending}
          onYes={() => ending.mutate()}
        />
      ) : (
        <Confirm
          label="Take our band off"
          question={`Take ${band?.display_name ?? "your band"} off this concert? The venue is told, and can’t add you again.`}
          yes="Yes, take us off"
          busy={ending.isPending}
          onYes={() => ending.mutate()}
        />
      )}
      {ending.isError && (
        <Notice>
          {explain(ending.error, { not_editable: "It has already started." })}
        </Notice>
      )}
    </div>
  );
}
