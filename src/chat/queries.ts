"use client";

import { type QueryClient, useQuery } from "@tanstack/react-query";
import { type Answer, api } from "@/api/client";
import { useList } from "@/api/list";
import type { Message } from "./socket";

export type Conversation = Answer<"/v1/conversations", "get">["items"][number];
export type Box = "inbox" | "requests";

export function boxKey(acting: string, box?: Box) {
  return box ? ["conversations", acting, box] : ["conversations", acting];
}

export function useBox(acting: string, box: Box) {
  return useList(boxKey(acting, box), (cursor, signal) =>
    api("get", "/v1/conversations", {
      query: { box, cursor, limit: 30 },
      acting,
      signal,
    }),
  );
}

/** The API has only the two lists, newest first. What somebody opens is nearly always on top. */
async function find(
  acting: string,
  fits: (one: Conversation) => boolean,
  signal: AbortSignal,
): Promise<Conversation | null> {
  for (const box of ["requests", "inbox"] as const) {
    let cursor: string | undefined;
    do {
      const page = await api("get", "/v1/conversations", {
        query: { box, cursor, limit: 100 },
        acting,
        signal,
      });
      const found = page.items.find(fits);
      if (found) return found;
      cursor = page.next_cursor ?? undefined;
    } while (cursor);
  }
  return null;
}

export function useConversation(acting: string, id: string) {
  return useQuery({
    queryKey: [...boxKey(acting), "one", id],
    queryFn: ({ signal }) => find(acting, (one) => one.id === id, signal),
  });
}

export function useConversationWith(
  acting: string,
  profile: string | undefined,
) {
  return useQuery({
    queryKey: [...boxKey(acting), "with", profile],
    queryFn: ({ signal }) =>
      find(acting, (one) => one.other_profile?.id === profile, signal),
    enabled: profile !== undefined,
  });
}

// --- The messages of one conversation, oldest first ---

export type Talk = { items: Message[]; hasOlder: boolean };

export function talkKey(acting: string, id: string) {
  return ["messages", acting, id];
}

/** `now` wins where both have a message: it may be deleted meanwhile. */
export function merge(before: Message[], now: Message[]): Message[] {
  const all = new Map([...before, ...now].map((one) => [one.seq, one]));
  return [...all.values()].sort((a, b) => a.seq - b.seq);
}

const PAGE = 50;

export function useTalk(acting: string, id: string, queries: QueryClient) {
  return useQuery({
    queryKey: talkKey(acting, id),
    queryFn: async ({ signal }): Promise<Talk> => {
      const page = await api(
        "get",
        "/v1/conversations/{conversation_id}/messages",
        {
          path: { conversation_id: id },
          query: { limit: PAGE },
          acting,
          signal,
        },
      );
      const before = queries.getQueryData<Talk>(talkKey(acting, id));
      const last = before?.items.at(-1)?.seq ?? 0;
      // A long absence: between what is here and what came, something is missing.
      if (!before || (page.items[0]?.seq ?? 0) > last + 1) {
        return { items: page.items, hasOlder: page.has_more };
      }
      return {
        items: merge(before.items, page.items),
        hasOlder: before.hasOlder,
      };
    },
  });
}

export async function loadOlder(
  queries: QueryClient,
  acting: string,
  id: string,
  before_seq: number,
): Promise<void> {
  const page = await api(
    "get",
    "/v1/conversations/{conversation_id}/messages",
    {
      path: { conversation_id: id },
      query: { limit: PAGE, before_seq },
      acting,
    },
  );
  queries.setQueryData<Talk>(
    talkKey(acting, id),
    (now) =>
      now && { items: merge(page.items, now.items), hasOlder: page.has_more },
  );
}

/** A new message, if everything before it is here. Otherwise everything new is fetched. */
export function add(
  queries: QueryClient,
  acting: string,
  message: Message,
): void {
  const key = talkKey(acting, message.conversation_id);
  const talk = queries.getQueryData<Talk>(key);
  if (!talk) return;
  const last = talk.items.at(-1)?.seq ?? 0;
  if (message.seq > last + 1) queries.invalidateQueries({ queryKey: key });
  else
    queries.setQueryData<Talk>(key, {
      ...talk,
      items: merge(talk.items, [message]),
    });
}

export function markDeleted(
  queries: QueryClient,
  conversation: string,
  seq: number,
): void {
  queries.setQueriesData<Talk>(
    {
      predicate: ({ queryKey: [what, , id] }) =>
        what === "messages" && id === conversation,
    },
    (talk) =>
      talk && {
        ...talk,
        items: talk.items.map((one) =>
          one.seq === seq ? { ...one, body: "", deleted: true } : one,
        ),
      },
  );
}
