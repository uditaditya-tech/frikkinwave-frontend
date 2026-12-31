"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, Refused } from "@/api/client";
import { explain } from "@/api/explain";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { ago } from "@/ui/when";
import { Composer } from "./composer";
import {
  add,
  boxKey,
  type Conversation,
  loadOlder,
  markDeleted,
  type Talk,
  useConversation,
  useTalk,
} from "./queries";
import { useSocket } from "./room";
import { type Message, NotSent, sendMessage } from "./socket";

export const WORDS: Record<string, string> = {
  awaiting_reply: "You can write more once they have answered.",
  not_allowed: "You can’t write to them.",
  rate_limited: "Those were many messages. Wait a minute, then try again.",
  not_found: "They are not here any more.",
  invalid: "That can’t be sent.",
};

export function TalkPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ActingAs>
      {(acting) => (
        <Opened key={`${acting.id} ${id}`} acting={acting} id={id} />
      )}
    </ActingAs>
  );
}

function Opened({ acting, id }: { acting: Mine; id: string }) {
  const queries = useQueryClient();
  const about = useConversation(acting.id, id);
  const talk = useTalk(acting.id, id, queries);
  return (
    <Load query={about} what="the conversation">
      {(found) =>
        found ? (
          <Load query={talk} what="the messages">
            {(data) => <Shown acting={acting.id} about={found} talk={data} />}
          </Load>
        ) : (
          notFound()
        )
      }
    </Load>
  );
}

/** Written here, and not known to be saved yet. */
type Pending = { id: string; body: string; error?: string };

function Shown({
  acting,
  about,
  talk,
}: {
  acting: string;
  about: Conversation;
  talk: Talk;
}) {
  const queries = useQueryClient();
  const socket = useSocket();
  const [pending, setPending] = useState<Pending[]>([]);
  const other = about.other_profile;
  const isAsked =
    about.status === "requested" &&
    talk.items.at(-1)?.sender_profile_id !== acting;
  // After 30 days without an answer they may be asked once more.
  const isWaiting =
    about.status === "requested" &&
    !isAsked &&
    Date.now() - Date.parse(about.last_message.created_at) < 30 * 86_400_000;

  async function send(one: Pending) {
    if (!other) return;
    setPending((all) =>
      all.some((each) => each.id === one.id)
        ? all.map((each) =>
            each.id === one.id ? { id: one.id, body: one.body } : each,
          )
        : [...all, one],
    );
    try {
      const to = { conversation: about.id, profile: other.id };
      const saved = await sendMessage(
        socket.current,
        acting,
        to,
        one.id,
        one.body,
      );
      add(queries, acting, saved);
      setPending((all) => all.filter((each) => each.id !== one.id));
      queries.invalidateQueries({ queryKey: boxKey(acting) }); // answering accepts, too
    } catch (error) {
      const words =
        error instanceof NotSent
          ? (WORDS[error.code] ?? "That was not sent.")
          : explain(error as Error, WORDS);
      setPending((all) =>
        all.map((each) =>
          each.id === one.id ? { ...each, error: words } : each,
        ),
      );
    }
  }

  return (
    <section
      aria-label={`Messages with ${other?.display_name ?? "somebody who left"}`}
      className="flex h-[calc(100dvh-12rem)] min-h-96 flex-col border-2 border-ink bg-card sm:h-[calc(100dvh-11rem)]"
    >
      <header className="flex items-center gap-3 border-ink border-b-2 p-3">
        <Link
          href="/messages"
          className="flex min-h-11 min-w-11 items-center justify-center md:hidden"
        >
          <span aria-hidden="true">←</span>
          <span className="sr-only">All messages</span>
        </Link>
        <Avatar
          name={other?.display_name ?? "?"}
          url={other?.avatar_url ?? null}
          size="small"
        />
        <div className="min-w-0">
          <h2 className="truncate text-xl">
            {other ? (
              <Link href={`/@${other.handle}`}>{other.display_name}</Link>
            ) : (
              "Somebody who left"
            )}
          </h2>
          {about.other_is_online && <p className="text-sm text-teal">online</p>}
        </div>
      </header>
      <Lines
        acting={acting}
        about={about}
        talk={talk}
        pending={pending}
        again={send}
      />
      <footer className="flex flex-col gap-3 border-ink border-t-2 p-3">
        {isAsked && <Answer acting={acting} about={about} />}
        {!other ? (
          <p>They are not here any more.</p>
        ) : isWaiting ? (
          <p role="status">
            Your message is there. You can write more once they have answered.
          </p>
        ) : (
          <Composer
            onSend={(body) => send({ id: crypto.randomUUID(), body })}
          />
        )}
      </footer>
    </section>
  );
}

/** Somebody writes for the first time. They are not told about a no. */
function Answer({ acting, about }: { acting: string; about: Conversation }) {
  const queries = useQueryClient();
  const router = useRouter();
  const answering = useMutation({
    mutationFn: (answer: "accept" | "decline") =>
      api("post", "/v1/conversations/{conversation_id}/{answer}", {
        path: { conversation_id: about.id, answer },
        acting,
      }),
    onSuccess: (now, answer) => {
      // A declined one is in no list any more, and there is nothing left to do here.
      if (answer === "decline") router.replace("/messages");
      else queries.setQueryData([...boxKey(acting), "one", about.id], now);
      for (const box of ["inbox", "requests"] as const)
        queries.invalidateQueries({ queryKey: boxKey(acting, box) });
    },
  });
  return (
    <div>
      <p className="mb-3">
        {about.other_profile?.display_name ?? "Somebody"} writes to you for the
        first time. If you answer, they can write more. If you decline, they are
        not told.
      </p>
      <div className="flex gap-3">
        <Button
          busy={answering.isPending}
          onClick={() => answering.mutate("accept")}
        >
          Accept
        </Button>
        <Button
          kind="quiet"
          busy={answering.isPending}
          onClick={() => answering.mutate("decline")}
        >
          Decline
        </Button>
      </div>
      {answering.isError && <Notice>{explain(answering.error)}</Notice>}
    </div>
  );
}

function Lines({
  acting,
  about,
  talk,
  pending,
  again,
}: {
  acting: string;
  about: Conversation;
  talk: Talk;
  pending: Pending[];
  again: (one: Pending) => void;
}) {
  const queries = useQueryClient();
  const box = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);
  const height = useRef(0);
  const first = talk.items[0]?.seq ?? 0;
  const last = talk.items.at(-1)?.seq ?? 0;
  const older = useMutation({
    mutationFn: () => loadOlder(queries, acting, about.id, first),
  });

  // New lines come into view, unless somebody is reading further up. Older ones are added on
  // top without moving what is being read.
  const shownFirst = useRef(first);
  // biome-ignore lint/correctness/useExhaustiveDependencies: whenever a line is added
  useLayoutEffect(() => {
    const now = box.current;
    if (!now) return;
    if (first < shownFirst.current)
      now.scrollTop += now.scrollHeight - height.current;
    else if (isAtEnd.current) now.scrollTop = now.scrollHeight;
    shownFirst.current = first;
    height.current = now.scrollHeight;
  }, [first, last, pending.length]);

  useReading(acting, about, last);

  return (
    <div
      ref={box}
      role="log"
      aria-label="Messages"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: so that the arrow keys can scroll it
      tabIndex={0}
      onScroll={({ currentTarget: now }) => {
        isAtEnd.current =
          now.scrollHeight - now.scrollTop - now.clientHeight < 80;
      }}
      className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
    >
      {talk.hasOlder && (
        <div className="self-center">
          <Button busy={older.isPending} onClick={() => older.mutate()}>
            {older.isError
              ? "That did not work. Try again"
              : "Show older messages"}
          </Button>
        </div>
      )}
      {talk.items.map((one) => (
        <Line key={one.seq} acting={acting} message={one} />
      ))}
      {pending.map((one) => (
        <div key={one.id} className="max-w-[85%] self-end">
          <p className="whitespace-pre-line border-2 border-ink border-dashed px-3 py-2">
            {one.body}
          </p>
          {one.error ? (
            <p role="alert" className="text-right text-red-dark text-sm">
              {one.error}{" "}
              <button
                type="button"
                onClick={() => again(one)}
                className="min-h-8 underline"
              >
                Try again
              </button>
            </p>
          ) : (
            <p className="text-right text-soft text-sm">Sending …</p>
          )}
        </div>
      ))}
    </div>
  );
}

function Line({ acting, message }: { acting: string; message: Message }) {
  const queries = useQueryClient();
  const isOurs = message.sender_profile_id === acting;
  const deleting = useMutation({
    mutationFn: () =>
      api("delete", "/v1/conversations/{conversation_id}/messages/{seq}", {
        path: { conversation_id: message.conversation_id, seq: message.seq },
        acting,
      }),
    onSuccess: () => {
      markDeleted(queries, message.conversation_id, message.seq);
      queries.invalidateQueries({ queryKey: boxKey(acting) });
    },
  });
  return (
    <div className={`max-w-[85%] ${isOurs ? "self-end" : "self-start"}`}>
      {message.deleted ? (
        <p className="border-2 border-line px-3 py-2 text-soft">
          Message deleted
        </p>
      ) : (
        <p
          className={`whitespace-pre-line border-2 border-ink px-3 py-2 ${isOurs ? "bg-mustard" : "bg-paper"}`}
        >
          {message.body}
        </p>
      )}
      <p className={`text-soft text-sm ${isOurs ? "text-right" : ""}`}>
        {isOurs && !message.sent_by_me && "Another admin · "}
        {ago(message.created_at)}
        {isOurs && !message.deleted && (
          <>
            {" · "}
            <button
              type="button"
              onClick={() => !deleting.isPending && deleting.mutate()}
              className="min-h-8 underline underline-offset-4"
            >
              Delete<span className="sr-only"> this message for both</span>
            </button>
          </>
        )}
      </p>
      {deleting.isError && (
        <p role="alert" className="text-red-dark text-sm">
          {explain(deleting.error)}
        </p>
      )}
    </div>
  );
}

/** Says how far it was read, once somebody really looks at it. */
function useReading(acting: string, about: Conversation, last: number): void {
  const queries = useQueryClient();
  const told = useRef(0);
  const { id, unread_count } = about;
  const isNew = last > 0 && unread_count > 0;
  useEffect(() => {
    if (!isNew) return;
    async function read() {
      if (document.visibilityState !== "visible" || told.current >= last)
        return;
      told.current = last;
      try {
        await api("put", "/v1/conversations/{conversation_id}/read", {
          path: { conversation_id: id },
          body: { seq: last },
          acting,
        });
        queries.invalidateQueries({ queryKey: boxKey(acting) });
      } catch (error) {
        if (!(error instanceof Refused)) throw error;
        told.current = 0; // the next message tries again
      }
    }
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [isNew, last, acting, id, queries]);
}
