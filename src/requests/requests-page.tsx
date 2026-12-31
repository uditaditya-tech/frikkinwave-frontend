"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { Posted, Sent } from "@/opportunities/applications";
import { NameOf, Person, useName } from "@/profiles/names";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/field";
import { List } from "@/ui/list";
import { Notice } from "@/ui/notice";
import { ago } from "@/ui/when";
import {
  type Box,
  type JamInvite,
  REQUEST_WORDS,
  type Request,
  useJamInvites,
  useRequests,
} from "./queries";

export function RequestsPage() {
  return (
    <ActingAs>
      {(acting) => <Requests key={acting.id} acting={acting} />}
    </ActingAs>
  );
}

function Requests({ acting }: { acting: Mine }) {
  const isMusician = acting.type === "musician";
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10">
      <div>
        <h1 className="text-4xl sm:text-5xl">Requests</h1>
        <p className="mt-2 text-soft">
          To and from {acting.display_name}. The menu at the top changes that.
        </p>
      </div>
      {isMusician || acting.type === "band" ? (
        <>
          <Memberships acting={acting} box="incoming" />
          {isMusician && <Jams acting={acting.id} box="incoming" />}
          {isMusician && <Sent acting={acting.id} />}
          <Posted acting={acting.id} what={isMusician ? "Jams" : "Auditions"} />
          <Memberships acting={acting} box="outgoing" />
          {isMusician && <Jams acting={acting.id} box="outgoing" />}
        </>
      ) : (
        <p>
          Only musicians and bands get requests. Act as one of them to see
          theirs.
        </p>
      )}
    </div>
  );
}

const CARD = "flex flex-col gap-3 border-2 border-ink bg-card p-4";

// --- Bands and their members ---

function Memberships({ acting, box }: { acting: Mine; box: Box }) {
  const isIncoming = box === "incoming";
  return (
    <List
      list={useRequests(acting.id, box)}
      what="the requests"
      title={isIncoming ? "Waiting for your answer" : "Waiting for theirs"}
      empty={isIncoming && "Nobody asks you anything right now."}
    >
      {(one) => (
        <Membership key={one.id} acting={acting} box={box} request={one} />
      )}
    </List>
  );
}

function day(date: string | null): string {
  return date
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(date))
    : "";
}

/** What is asked, seen from the side that asks, and from the one that answers. */
function wish(request: Request, box: Box): string {
  const dates = `${day(request.past_joined_on)} to ${day(request.past_left_on)}`;
  if (box === "incoming") {
    if (request.kind === "invite") return "invites you to join the band";
    if (request.kind === "join_request") return "asks to join your band";
    return `would like to list you as a former member, ${dates}`;
  }
  if (request.kind === "invite") return "is invited to join your band";
  if (request.kind === "join_request") return "is asked whether you can join";
  return `is asked to be listed as a former member, ${dates}`;
}

function Membership({
  acting,
  box,
  request,
}: {
  acting: Mine;
  box: Box;
  request: Request;
}) {
  const queries = useQueryClient();
  const [share, setShare] = useState(true);
  const isPast = request.kind === "past_member";
  const answering = useMutation({
    mutationFn: async (answer: "accept" | "reject" | "withdraw") => {
      const as = { path: { request_id: request.id }, acting: acting.id };
      if (answer === "accept") {
        await api("post", "/v1/membership-requests/{request_id}/accept", {
          ...as,
          body: { share_to_feed: share && !isPast },
        });
      } else if (answer === "reject")
        await api("post", "/v1/membership-requests/{request_id}/reject", as);
      else
        await api("post", "/v1/membership-requests/{request_id}/withdraw", as);
    },
    onSuccess: () => queries.invalidateQueries({ queryKey: ["members"] }),
    // Also after a no: it may have been answered in another tab.
    onSettled: (_, error) =>
      !error &&
      queries.invalidateQueries({ queryKey: ["requests", acting.id] }),
  });
  return (
    <li className={CARD}>
      <Person
        profile={acting.type === "band" ? request.musician : request.band}
      >
        {wish(request, box)} · {ago(request.created_at)}
      </Person>
      {box === "incoming" && !isPast && (
        <Checkbox
          label="Tell it in the feed if you accept"
          checked={share}
          onChange={(event) => setShare(event.target.checked)}
        />
      )}
      <Answers
        isIncoming={box === "incoming"}
        busy={answering.isPending || answering.isSuccess}
        error={answering.error}
        words={REQUEST_WORDS}
        onAnswer={answering.mutate}
      />
    </li>
  );
}

function Answers({
  isIncoming,
  busy,
  error,
  words,
  onAnswer,
}: {
  isIncoming: boolean;
  busy: boolean;
  error: Error | null;
  words: Record<string, string>;
  onAnswer: (answer: "accept" | "reject" | "withdraw") => void;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {isIncoming ? (
          <>
            <Button kind="loud" busy={busy} onClick={() => onAnswer("accept")}>
              Accept
            </Button>
            <Button busy={busy} onClick={() => onAnswer("reject")}>
              Decline
            </Button>
          </>
        ) : (
          <Button kind="quiet" busy={busy} onClick={() => onAnswer("withdraw")}>
            Take it back
          </Button>
        )}
      </div>
      {error && <Notice>{explain(error, words)}</Notice>}
    </>
  );
}

// --- Jams ---

function Jams({ acting, box }: { acting: string; box: Box }) {
  return (
    <List
      list={useJamInvites(acting, box)}
      what="the jam invites"
      title={
        box === "incoming"
          ? "They want to jam with you"
          : "You asked them to jam"
      }
    >
      {(one) => <Jam key={one.id} acting={acting} box={box} invite={one} />}
    </List>
  );
}

const JAM_STATES: Record<JamInvite["status"], string> = {
  pending: "Waiting for an answer",
  accepted: "It’s a jam! Write to each other to find a day.",
  rejected: "Declined. They are not told.",
  withdrawn: "Taken back",
  expired: "Nobody answered in time",
  cancelled: "Cancelled",
};

function Jam({
  acting,
  box,
  invite,
}: {
  acting: string;
  box: Box;
  invite: JamInvite;
}) {
  const queries = useQueryClient();
  const other = useName(
    box === "incoming" ? invite.inviter_profile_id : invite.invitee_profile_id,
  );
  const answering = useMutation({
    mutationFn: (answer: "accept" | "reject" | "withdraw") =>
      api("post", "/v1/jam-invites/{invite_id}/{answer}", {
        path: { invite_id: invite.id, answer },
        acting,
      }),
    onSuccess: () =>
      queries.invalidateQueries({ queryKey: ["jam-invites", acting] }),
  });
  return (
    <li className={CARD}>
      {other ? (
        <Person profile={other}>{ago(invite.created_at)}</Person>
      ) : (
        <p>{other === null ? "Somebody who left" : "…"}</p>
      )}
      {invite.message && (
        <p className="whitespace-pre-line">{invite.message}</p>
      )}
      {invite.jampad_id && (
        <p>
          At <NameOf id={invite.jampad_id} />
        </p>
      )}
      {invite.status === "pending" ? (
        <Answers
          isIncoming={box === "incoming"}
          busy={answering.isPending || answering.isSuccess}
          error={answering.error}
          words={REQUEST_WORDS}
          onAnswer={answering.mutate}
        />
      ) : (
        <p className="font-medium">{JAM_STATES[invite.status]}</p>
      )}
    </li>
  );
}
