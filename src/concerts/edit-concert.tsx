"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notFound, useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { api, Refused } from "@/api/client";
import { Fresh } from "@/shell/fresh";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { ButtonLink } from "@/ui/button";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { Stale } from "@/ui/stale";
import { useConcert } from "./concert-page";
import { type Concert, type Draft, fromConcert, toBody } from "./draft";
import { ConcertForm } from "./form";

export function EditConcert() {
  const { id } = useParams<{ id: string }>();
  return (
    <ActingAs>
      {(acting) => (
        <Prepare key={`${id} ${acting.id}`} id={id} acting={acting} />
      )}
    </ActingAs>
  );
}

/** The form needs the names of the bands before it can start. */
function Prepare({ id, acting }: { id: string; acting: Mine }) {
  return (
    <Load query={useConcert(id)} what="the concert">
      {(concert) =>
        acting.id === concert.venue_id ? (
          <Fresh>{(done) => <Hold concert={concert} done={done} />}</Fresh>
        ) : (
          notFound()
        )
      }
    </Load>
  );
}

/** Keeps the version that was opened, whatever is loaded again while somebody types. */
function Hold({ concert, done }: { concert: Concert; done: () => void }) {
  const [base, setBase] = useState(concert);
  return <Named concert={base} onLoad={setBase} done={done} />;
}

type Parts = {
  concert: Concert;
  onLoad: (now: Concert) => void;
  done: () => void;
};

function Named({ concert, onLoad, done }: Parts) {
  const ids = concert.performer_band_ids;
  const names = useQuery({
    queryKey: ["line-up", ...ids],
    queryFn: async ({ signal }) =>
      ids.length
        ? (await api("get", "/v1/profiles", { query: { id: ids }, signal }))
            .items
        : [],
  });
  if (
    concert.status === "cancelled" ||
    Date.parse(concert.starts_at) <= Date.now()
  ) {
    return (
      <Notice>
        <p className="mb-3">
          This concert has started or is cancelled, so it can’t be changed.
        </p>
        <ButtonLink href={`/concerts/${concert.id}`}>
          Go to the concert
        </ButtonLink>
      </Notice>
    );
  }
  return (
    <Load query={names} what="the line-up">
      {(bands) => (
        <Edit
          key={concert.version}
          concert={concert}
          bands={bands}
          onLoad={onLoad}
          done={done}
        />
      )}
    </Load>
  );
}

function Edit({
  concert,
  bands,
  onLoad,
  done,
}: Parts & { bands: Draft["bands"] }) {
  const router = useRouter();
  const queries = useQueryClient();
  const key = ["concert", concert.id];
  const path = { concert_id: concert.id };
  const saving = useMutation({
    mutationFn: (draft: Draft) =>
      api("patch", "/v1/concerts/{concert_id}", {
        path,
        body: { ...toBody(draft), version: concert.version },
        acting: concert.venue_id,
      }),
    onSuccess: (saved) => {
      done();
      router.push(`/concerts/${concert.id}`);
      queries.setQueryData(key, saved);
      queries.invalidateQueries({ queryKey: ["concerts"] });
    },
  });
  const loading = useMutation({
    mutationFn: () => api("get", "/v1/concerts/{concert_id}", { path }),
    onSuccess: onLoad,
  });
  const isOld =
    saving.error instanceof Refused && saving.error.code === "version_conflict";
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-4xl sm:text-5xl">{concert.title}</h1>
      <ConcertForm
        start={fromConcert(concert, bands)}
        isNew={false}
        acting={concert.venue_id}
        save={saving.mutateAsync}
        saving={saving.isPending || saving.isSuccess}
        error={saving.error}
        problem={
          isOld && (
            <Stale
              what="concert"
              load={loading.mutate}
              loading={loading.isPending}
              failed={loading.isError}
            />
          )
        }
      />
    </div>
  );
}
