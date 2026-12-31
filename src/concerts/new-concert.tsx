"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/api/client";
import { Fresh } from "@/shell/fresh";
import type { Mine } from "@/shell/me";
import { Only } from "@/shell/only";
import { ActingAs } from "@/shell/signed-in";
import { BLANK, type Draft, toBody } from "./draft";
import { ConcertForm } from "./form";

export function NewConcert() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-4xl sm:text-5xl">Announce a concert</h1>
      <ActingAs>
        {(acting) => (
          <Only kind="venue" acting={acting}>
            <Fresh>
              {(done) => <Create key={acting.id} venue={acting} done={done} />}
            </Fresh>
          </Only>
        )}
      </ActingAs>
    </div>
  );
}

function Create({ venue, done }: { venue: Mine; done: () => void }) {
  const router = useRouter();
  const queries = useQueryClient();
  const [client_request_id] = useState(() => crypto.randomUUID()); // so a retry adds nothing
  const creating = useMutation({
    mutationFn: (draft: Draft) =>
      api("post", "/v1/concerts", {
        body: {
          ...toBody(draft),
          client_request_id,
          share_to_feed: draft.share,
        },
        acting: venue.id,
      }),
    onSuccess: (made) => {
      done();
      queries.setQueryData(["concert", made.id], made);
      queries.invalidateQueries({ queryKey: ["concerts"] });
      router.push(`/concerts/${made.id}`);
    },
  });
  return (
    <>
      <p>
        At <span className="font-medium">{venue.display_name}</span>,{" "}
        {venue.city}.
      </p>
      <ConcertForm
        start={BLANK}
        isNew
        acting={venue.id}
        save={creating.mutateAsync}
        saving={creating.isPending || creating.isSuccess}
        error={creating.error}
      />
    </>
  );
}
