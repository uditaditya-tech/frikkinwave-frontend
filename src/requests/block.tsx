"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { useList } from "@/api/list";
import type { Profile } from "@/profiles/draft";
import { Person, type Summary } from "@/profiles/names";
import type { Mine } from "@/shell/me";
import { Button } from "@/ui/button";
import { List } from "@/ui/list";
import { Notice } from "@/ui/notice";

function useBlocks(acting: string) {
  return useList(["blocks", acting], (cursor, signal) =>
    api("get", "/v1/blocks", { query: { cursor }, acting, signal }),
  );
}

function useBlocking(acting: string, profile_id: string) {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) =>
      api(on ? "put" : "delete", "/v1/blocks/{profile_id}", {
        path: { profile_id },
        acting,
      }),
    // It also takes back whatever was open between the two.
    onSuccess: () => {
      for (const key of ["blocks", "requests", "jam-invites", "conversations"])
        queries.invalidateQueries({ queryKey: [key, acting] });
    },
  });
}

export function Block({ acting, profile }: { acting: Mine; profile: Profile }) {
  const blocking = useBlocking(acting.id, profile.id);
  if (blocking.isSuccess) {
    return (
      <Notice kind="good">
        <p>
          {blocking.variables
            ? `${acting.display_name} has blocked ${profile.display_name}. They are not told.`
            : `${profile.display_name} is not blocked any more.`}
        </p>
        {blocking.variables && (
          <Button kind="quiet" onClick={() => blocking.mutate(false)}>
            Undo
          </Button>
        )}
      </Notice>
    );
  }
  return (
    <div className="flex max-w-xl flex-col items-start gap-4 border-2 border-ink bg-card p-4">
      <p>
        {profile.display_name} and {acting.display_name} can’t write to, invite
        or answer each other any more. What is open between you is cancelled.
        Your page stays public. They are not told.
      </p>
      {blocking.isError && <Notice>{explain(blocking.error)}</Notice>}
      <Button
        kind="loud"
        busy={blocking.isPending}
        onClick={() => blocking.mutate(true)}
      >
        Block them
      </Button>
    </div>
  );
}

/** Everybody the profile has blocked, to change your mind about. Usually nobody. */
export function Blocked({ acting }: { acting: Mine }) {
  return (
    <List
      list={useBlocks(acting.id)}
      what="the list"
      title={`Blocked by ${acting.display_name}`}
    >
      {(one) => <One key={one.id} acting={acting.id} profile={one} />}
    </List>
  );
}

function One({ acting, profile }: { acting: string; profile: Summary }) {
  const blocking = useBlocking(acting, profile.id);
  return (
    <li className="flex flex-wrap items-center gap-4">
      <Person profile={profile} />
      <Button
        kind="quiet"
        busy={blocking.isPending}
        onClick={() => blocking.mutate(false)}
      >
        Unblock<span className="sr-only"> {profile.display_name}</span>
      </Button>
      {blocking.isError && <Notice>{explain(blocking.error)}</Notice>}
    </li>
  );
}
