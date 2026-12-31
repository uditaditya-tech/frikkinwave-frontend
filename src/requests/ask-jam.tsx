"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import type { Profile } from "@/profiles/draft";
import type { Summary } from "@/profiles/names";
import { Finder } from "@/search/finder";
import type { Mine } from "@/shell/me";
import { Button } from "@/ui/button";
import { TextArea } from "@/ui/field";
import { Notice } from "@/ui/notice";

const WORDS = {
  already_pending: "You have asked them already. Wait for their answer.",
};

export function AskJam({ acting, to }: { acting: Mine; to: Profile }) {
  const queries = useQueryClient();
  const [message, setMessage] = useState("");
  const [place, setPlace] = useState<Summary>();
  const asking = useMutation({
    mutationFn: () =>
      api("post", "/v1/jam-invites", {
        body: { invitee_profile_id: to.id, message, jampad_id: place?.id },
        acting: acting.id,
      }),
    onSuccess: () =>
      queries.invalidateQueries({ queryKey: ["jam-invites", acting.id] }),
  });
  if (asking.isSuccess) {
    return (
      <Notice kind="good">
        Asked. You get an alert when {to.display_name} says yes.
      </Notice>
    );
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!asking.isPending) asking.mutate();
  }
  return (
    <form
      onSubmit={submit}
      aria-label="Ask to jam"
      className="flex max-w-xl flex-col gap-4 border-2 border-ink bg-card p-4"
    >
      <TextArea
        label="What do you have in mind? (optional)"
        maxLength={1000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />
      {place ? (
        <p className="flex flex-wrap items-center gap-3">
          <span>
            Place: <span className="font-medium">{place.display_name}</span>
          </span>
          <Button kind="quiet" onClick={() => setPlace(undefined)}>
            Remove
          </Button>
        </p>
      ) : (
        <Finder
          kind="jampad"
          label="Suggest a jam pad (optional)"
          acting={acting.id}
          taken={[]}
          onFound={setPlace}
        />
      )}
      {asking.isError && <Notice>{explain(asking.error, WORDS)}</Notice>}
      <div>
        <Button type="submit" kind="loud" busy={asking.isPending}>
          {asking.isPending ? "Sending …" : "Ask them"}
        </Button>
      </div>
    </form>
  );
}
