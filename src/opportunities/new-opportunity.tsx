"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/api/client";
import { Fresh } from "@/shell/fresh";
import type { Mine } from "@/shell/me";
import { Only } from "@/shell/only";
import { ActingAs } from "@/shell/signed-in";
import { blank, closesAt, type Draft, type Type, WORDS } from "./draft";
import { OpportunityForm } from "./form";

export function NewOpportunity({ type }: { type: Type }) {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-4xl sm:text-5xl">{WORDS[type].heading}</h1>
      <ActingAs>
        {(acting) => (
          <Only kind={WORDS[type].kind} acting={acting}>
            <Fresh>
              {(done) => (
                <Create
                  key={acting.id}
                  type={type}
                  author={acting}
                  done={done}
                />
              )}
            </Fresh>
          </Only>
        )}
      </ActingAs>
    </div>
  );
}

function Create({
  type,
  author,
  done,
}: {
  type: Type;
  author: Mine;
  done: () => void;
}) {
  const router = useRouter();
  const queries = useQueryClient();
  const [client_request_id] = useState(() => crypto.randomUUID()); // so a retry adds nothing
  const [start] = useState(blank);
  const creating = useMutation({
    mutationFn: (draft: Draft) =>
      api("post", "/v1/opportunities", {
        body: {
          client_request_id,
          type,
          title: draft.title,
          description: draft.description,
          closes_at: closesAt(draft),
          share_to_feed: draft.share,
          ...(draft.place ? { jampad_id: draft.place.id } : {}),
        },
        acting: author.id,
      }),
    onSuccess: (made) => {
      done();
      queries.setQueryData(["opportunity", made.id], made);
      queries.invalidateQueries({ queryKey: ["opportunities"] });
      router.push(`${WORDS[type].path}/${made.id}`);
    },
  });
  return (
    <OpportunityForm
      type={type}
      start={start}
      acting={author.id}
      save={creating.mutateAsync}
      saving={creating.isPending || creating.isSuccess}
      error={creating.error}
    />
  );
}
