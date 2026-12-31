"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import type { Profile } from "@/profiles/draft";
import { Person } from "@/profiles/names";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { Composer } from "./composer";
import { boxKey, useConversationWith } from "./queries";
import { WORDS } from "./talk";

/** /messages/to/handle: leads to the conversation, or starts it. */
export function FirstMessage() {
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
    <ActingAs>
      {(acting) => (
        <Load query={profile} what="the profile">
          {(data) => (
            <Start key={`${acting.id} ${data.id}`} acting={acting} to={data} />
          )}
        </Load>
      )}
    </ActingAs>
  );
}

function Start({ acting, to }: { acting: Mine; to: Profile }) {
  const router = useRouter();
  const queries = useQueryClient();
  const known = useConversationWith(acting.id, to.id);
  const found = known.data?.id;
  useEffect(() => {
    if (found) router.replace(`/messages/${found}`);
  }, [found, router]);

  // The same for the same words, so that a second try never becomes a second message.
  const last = useRef({ id: "", body: "" });
  const sending = useMutation({
    mutationFn: (body: string) => {
      if (last.current.body !== body)
        last.current = { id: crypto.randomUUID(), body };
      return api("post", "/v1/messages", {
        body: {
          to_profile_id: to.id,
          client_message_id: last.current.id,
          body,
        },
        acting: acting.id,
      });
    },
    onSuccess: (message) => {
      queries.invalidateQueries({ queryKey: boxKey(acting.id) });
      router.replace(`/messages/${message.conversation_id}`);
    },
  });
  if (acting.id === to.id)
    return <Notice>This is you. Act as another profile to write here.</Notice>;
  return (
    <Load query={known} what="your messages">
      {(talk) =>
        talk ? null : (
          <section className="flex flex-col gap-5 border-2 border-ink bg-card p-5">
            <h2 className="text-2xl">Your first message</h2>
            <Person profile={to}>
              @{to.handle} · {to.city}
            </Person>
            <p>
              They get one message from {acting.display_name}. You can write
              more once they have answered.
            </p>
            {sending.isError && (
              <Notice>
                <p>{explain(sending.error, WORDS)}</p>
                <p className="mt-2 whitespace-pre-line">
                  You wrote: {sending.variables}
                </p>
              </Notice>
            )}
            <Composer
              autoFocus
              busy={sending.isPending || sending.isSuccess}
              onSend={sending.mutate}
            />
          </section>
        )
      }
    </Load>
  );
}
