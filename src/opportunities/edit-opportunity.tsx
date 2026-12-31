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
import {
  closesAt,
  type Draft,
  fromOpportunity,
  type Opportunity,
  WORDS,
} from "./draft";
import { OpportunityForm } from "./form";
import { useOpportunity } from "./opportunity-page";

export function EditOpportunity() {
  const { id } = useParams<{ id: string }>();
  return (
    <ActingAs>
      {(acting) => (
        <Prepare key={`${id} ${acting.id}`} id={id} acting={acting} />
      )}
    </ActingAs>
  );
}

function Prepare({ id, acting }: { id: string; acting: Mine }) {
  return (
    <Load query={useOpportunity(id)} what="this">
      {(data) =>
        acting.id === data.author_profile_id ? (
          <Fresh>{(done) => <Hold opportunity={data} done={done} />}</Fresh>
        ) : (
          notFound()
        )
      }
    </Load>
  );
}

/** Keeps the version that was opened, whatever is loaded again while somebody types. */
function Hold({
  opportunity,
  done,
}: {
  opportunity: Opportunity;
  done: () => void;
}) {
  const [base, setBase] = useState(opportunity);
  return <Named opportunity={base} onLoad={setBase} done={done} />;
}

type Parts = {
  opportunity: Opportunity;
  onLoad: (now: Opportunity) => void;
  done: () => void;
};

/** The form needs the name of the place before it can start. */
function Named({ opportunity, onLoad, done }: Parts) {
  const place = opportunity.jampad_id;
  const names = useQuery({
    queryKey: ["place", place],
    queryFn: async ({ signal }) =>
      place
        ? (await api("get", "/v1/profiles", { query: { id: [place] }, signal }))
            .items
        : [],
  });
  if (opportunity.state === "closed") {
    return (
      <Notice>
        <p className="mb-3">This is closed, so it can’t be changed.</p>
        <ButtonLink href={`${WORDS[opportunity.type].path}/${opportunity.id}`}>
          Go there
        </ButtonLink>
      </Notice>
    );
  }
  return (
    <Load query={names} what="the place">
      {([found]) => (
        <Edit
          key={opportunity.version}
          opportunity={opportunity}
          place={found ?? null}
          onLoad={onLoad}
          done={done}
        />
      )}
    </Load>
  );
}

function Edit({
  opportunity,
  place,
  onLoad,
  done,
}: Parts & { place: Draft["place"] }) {
  const router = useRouter();
  const queries = useQueryClient();
  const path = { opportunity_id: opportunity.id };
  const saving = useMutation({
    mutationFn: (draft: Draft) =>
      api("patch", "/v1/opportunities/{opportunity_id}", {
        path,
        body: {
          version: opportunity.version,
          title: draft.title,
          description: draft.description,
          closes_at: closesAt(draft),
          ...(opportunity.type === "jam"
            ? { jampad_id: draft.place?.id ?? null }
            : {}),
        },
        acting: opportunity.author_profile_id,
      }),
    onSuccess: (saved) => {
      done();
      queries.setQueryData(["opportunity", opportunity.id], saved);
      queries.invalidateQueries({ queryKey: ["opportunities"] });
      router.push(`${WORDS[opportunity.type].path}/${opportunity.id}`);
    },
  });
  const loading = useMutation({
    mutationFn: () =>
      api("get", "/v1/opportunities/{opportunity_id}", { path }),
    onSuccess: onLoad,
  });
  const isOld =
    saving.error instanceof Refused && saving.error.code === "version_conflict";
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-4xl sm:text-5xl">{opportunity.title}</h1>
      <OpportunityForm
        type={opportunity.type}
        start={fromOpportunity(opportunity, place)}
        posted={opportunity.created_at}
        acting={opportunity.author_profile_id}
        save={saving.mutateAsync}
        saving={saving.isPending || saving.isSuccess}
        error={saving.error}
        problem={
          isOld && (
            <Stale
              what="post"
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
