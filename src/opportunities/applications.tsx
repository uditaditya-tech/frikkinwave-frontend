"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { type Answer, api } from "@/api/client";
import { useList } from "@/api/list";
import { useName } from "@/profiles/names";
import { Avatar } from "@/ui/avatar";
import { Select } from "@/ui/field";
import { List } from "@/ui/list";
import { ago, closes } from "@/ui/when";
import { type Opportunity, WORDS } from "./draft";

export type Application = Answer<"/v1/applications", "get">["items"][number];
type Status = Application["status"];

/** For the applicant, a declined jam looks like one without an answer: the API says so. */
export const STATES: Record<Status, string> = {
  applied: "Waiting for an answer",
  shortlisted: "On the shortlist",
  selected: "Chosen",
  rejected: "Declined",
  withdrawn: "Taken back",
  cancelled: "Cancelled",
};

const ROW =
  "group flex min-h-16 items-center gap-3 border-2 border-ink bg-card p-3 hover:bg-mustard";

/** What a musician has applied to. */
export function Sent({ acting }: { acting: string }) {
  const list = useList(["applications", acting], (cursor, signal) =>
    api("get", "/v1/applications", { query: { cursor }, acting, signal }),
  );
  return (
    <List list={list} what="your applications" title="Your applications">
      {(one) => <SentRow key={one.id} application={one} />}
    </List>
  );
}

function SentRow({ application }: { application: Application }) {
  const { data } = useQuery({
    queryKey: ["opportunity", application.opportunity_id],
    queryFn: ({ signal }) =>
      api("get", "/v1/opportunities/{opportunity_id}", {
        path: { opportunity_id: application.opportunity_id },
        signal,
      }),
  });
  const by = useName(data?.author_profile_id);
  return (
    <li>
      <Link href={`/applications/${application.id}`} className={ROW}>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{data?.title ?? "…"}</span>
          <span className="block text-soft text-sm group-hover:text-ink">
            {by && `${by.display_name} · `}
            {ago(application.created_at)}
          </span>
        </span>
        <span className="text-right text-sm">{STATES[application.status]}</span>
      </Link>
    </li>
  );
}

/** What this profile has posted, also what is closed: those who answered still wait. */
export function Posted({ acting, what }: { acting: string; what: string }) {
  return (
    <>
      <PostedList acting={acting} state="open" title={`${what} you posted`} />
      <PostedList
        acting={acting}
        state="closed"
        title={`${what} you posted, now closed`}
      />
    </>
  );
}

function PostedList({
  acting,
  state,
  title,
}: {
  acting: string;
  state: Opportunity["state"];
  title: string;
}) {
  const list = useList(
    ["opportunities", acting, "list", state],
    (cursor, signal) =>
      api("get", "/v1/opportunities", {
        query: { author_profile_id: acting, state, cursor },
        signal,
      }),
  );
  return (
    <List list={list} what="what you posted" title={title}>
      {(one) => (
        <li key={one.id}>
          <Link href={`${WORDS[one.type].path}/${one.id}`} className={ROW}>
            <span className="min-w-0 flex-1 font-medium">{one.title}</span>
            {state === "open" && (
              <span className="text-right text-sm">
                {closes(one.closes_at)}
              </span>
            )}
          </Link>
        </li>
      )}
    </List>
  );
}

/** Everybody who answered, for whoever posted it. */
export function Received({
  opportunity,
  acting,
}: {
  opportunity: string;
  acting: string;
}) {
  const [status, setStatus] = useState<Status | "">("");
  const list = useList(["received", opportunity, status], (cursor, signal) =>
    api("get", "/v1/opportunities/{opportunity_id}/applications", {
      path: { opportunity_id: opportunity },
      query: { status: status || undefined, cursor },
      acting,
      signal,
    }),
  );
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl">They answered</h2>
      <div className="max-w-60">
        <Select
          label="Show"
          value={status}
          onChange={(event) => setStatus(event.target.value as Status | "")}
        >
          <option value="">Everybody</option>
          {(["applied", "shortlisted", "selected", "rejected"] as const).map(
            (one) => (
              <option key={one} value={one}>
                {STATES[one]}
              </option>
            ),
          )}
        </Select>
      </div>
      <List list={list} what="the answers" empty="Nobody yet.">
        {(one) => <ReceivedRow key={one.id} application={one} />}
      </List>
    </section>
  );
}

function ReceivedRow({ application }: { application: Application }) {
  const by = useName(application.applicant_profile_id);
  const name = by === null ? "Somebody who left" : (by?.display_name ?? "…");
  return (
    <li>
      <Link href={`/applications/${application.id}`} className={ROW}>
        <Avatar name={name} url={by?.avatar_url ?? null} size="small" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{name}</span>
          <span className="line-clamp-1 text-soft text-sm group-hover:text-ink">
            {application.message || ago(application.created_at)}
          </span>
        </span>
        <span className="text-right text-sm">{STATES[application.status]}</span>
      </Link>
    </li>
  );
}
