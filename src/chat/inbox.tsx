"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Avatar } from "@/ui/avatar";
import { List } from "@/ui/list";
import { ago } from "@/ui/when";
import { type Box, type Conversation, useBox } from "./queries";
import { Room } from "./room";

/** The list and one conversation: side by side, and on a phone one after the other. */
export function Messages({ children }: { children: ReactNode }) {
  const isList = usePathname() === "/messages";
  return (
    <ActingAs>
      {(acting) => (
        <Room>
          <div className="grid gap-8 md:grid-cols-[18rem_1fr]">
            <div className={isList ? "" : "hidden md:block"}>
              <Inbox key={acting.id} acting={acting} />
            </div>
            <div className={`min-w-0 ${isList ? "hidden md:block" : ""}`}>
              {children}
            </div>
          </div>
        </Room>
      )}
    </ActingAs>
  );
}

function Inbox({ acting }: { acting: Mine }) {
  const [box, setBox] = useState<Box>("inbox");
  const inbox = useBox(acting.id, "inbox");
  const requests = useBox(acting.id, "requests");
  const waiting = requests.all?.length ?? 0;
  const tab =
    "min-h-11 flex-1 border-2 border-ink px-3 font-medium aria-pressed:bg-mustard bg-card";
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">Messages</h1>
      <p className="text-soft text-sm">Of {acting.display_name}</p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={box === "inbox"}
          onClick={() => setBox("inbox")}
          className={tab}
        >
          Inbox
        </button>
        <button
          type="button"
          aria-pressed={box === "requests"}
          onClick={() => setBox("requests")}
          className={tab}
        >
          Requests
          {waiting > 0 &&
            ` (${waiting}${requests.query.hasNextPage ? "+" : ""})`}
        </button>
      </div>
      <List
        list={box === "inbox" ? inbox : requests}
        what="your messages"
        empty={
          box === "inbox"
            ? "Nobody yet. Open somebody’s page and press Message."
            : "Nobody new wants to write to you."
        }
        className="flex flex-col border-ink border-t-2"
      >
        {(one) => <Row key={one.id} talk={one} acting={acting.id} />}
      </List>
    </div>
  );
}

function Row({ talk, acting }: { talk: Conversation; acting: string }) {
  const { id } = useParams<{ id?: string }>();
  const { other_profile: other, last_message: last } = talk;
  return (
    <li className="border-ink border-b-2">
      <Link
        href={`/messages/${talk.id}`}
        aria-current={id === talk.id ? "page" : undefined}
        className="group flex items-center gap-3 px-2 py-3 hover:bg-card aria-[current]:bg-mustard"
      >
        <Avatar
          name={other?.display_name ?? "?"}
          url={other?.avatar_url ?? null}
          size="small"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="truncate font-medium">
              {other?.display_name ?? "Somebody who left"}
            </span>
            {talk.other_is_online && (
              <span className="shrink-0 text-sm text-teal group-aria-[current]:text-ink">
                online
              </span>
            )}
          </span>
          <span
            className={`block truncate text-sm ${talk.unread_count ? "font-medium" : "text-soft group-aria-[current]:text-ink"}`}
          >
            {last.sender_profile_id === acting && "You: "}
            {last.deleted ? "message deleted" : last.body}
          </span>
          <span className="block text-soft text-sm group-aria-[current]:text-ink">
            {ago(last.created_at)}
          </span>
        </span>
        {talk.unread_count > 0 && (
          <span className="min-w-7 shrink-0 rounded-full bg-red px-2 text-center font-medium text-card text-sm">
            {talk.unread_count > 99 ? "99+" : talk.unread_count}
            <span className="sr-only"> new</span>
          </span>
        )}
      </Link>
    </li>
  );
}
