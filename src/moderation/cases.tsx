"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";
import { type Answer, api, Refused } from "@/api/client";
import { explain } from "@/api/explain";
import { useList } from "@/api/list";
import { NameOf } from "@/profiles/names";
import { SignedIn } from "@/shell/signed-in";
import { Button } from "@/ui/button";
import { TextArea } from "@/ui/field";
import { List } from "@/ui/list";
import { Notice } from "@/ui/notice";
import { ago } from "@/ui/when";
import { type Case, REASONS, type Reason } from "./report";

type Action = Answer<"/v1/moderation/actions", "get">["items"][number];
const VIEWS = { open: "To decide", closed: "Decided", record: "Record" };
type View = keyof typeof VIEWS;

/** The API answers "not found" to everybody who is not a moderator, and so does this page. */
export function ModerationPage() {
  return <SignedIn>{() => <Moderation />}</SignedIn>;
}

function Moderation() {
  const [view, setView] = useState<View>("open");
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-4xl sm:text-5xl">Moderation</h1>
      <div className="flex gap-2">
        {Object.entries(VIEWS).map(([one, label]) => (
          <button
            key={one}
            type="button"
            aria-pressed={view === one}
            onClick={() => setView(one as View)}
            className="min-h-11 border-2 border-ink bg-card px-4 font-medium aria-pressed:bg-mustard"
          >
            {label}
          </button>
        ))}
      </div>
      {view === "record" ? <Record /> : <Cases key={view} status={view} />}
    </div>
  );
}

function hide(error: Error | null): void {
  if (error instanceof Refused && error.status === 404) notFound();
}

export function reasons(one: Case): string {
  return Object.entries(one.reasons)
    .map(([reason, count]) => {
      const words = REASONS[reason as Reason] ?? reason;
      return count > 1 ? `${words} (${count})` : words;
    })
    .join(", ");
}

function Cases({ status }: { status: "open" | "closed" }) {
  const list = useList(["cases", status], (cursor, signal) =>
    api("get", "/v1/moderation/cases", { query: { status, cursor }, signal }),
  );
  hide(list.query.error);
  return (
    <List list={list} what="the cases" empty="Nothing here.">
      {(one) => (
        <li key={one.id}>
          <Link
            href={`/moderation/${one.id}`}
            className="group block border-2 border-ink bg-card p-4 hover:bg-mustard"
          >
            <span className="font-medium">
              A {one.target_type}, reported {one.report_count}{" "}
              {one.report_count === 1 ? "time" : "times"}
            </span>
            <span className="block text-sm">{reasons(one)}</span>
            {one.evidence?.text && (
              <span className="mt-2 line-clamp-2">{one.evidence.text}</span>
            )}
            <span className="block text-soft text-sm group-hover:text-ink">
              {ago(one.created_at)}
            </span>
          </Link>
        </li>
      )}
    </List>
  );
}

export const DONE: Record<Action["action"], string> = {
  dismiss: "Nothing wrong with it",
  remove_content: "Removed it",
  hide_profile: "Hid the profile",
  ban_user: "Banned the person",
  lift_hide: "Showed the profile again",
  lift_ban: "Lifted the ban",
};

function Record() {
  const list = useList(["actions"], (cursor, signal) =>
    api("get", "/v1/moderation/actions", { query: { cursor }, signal }),
  );
  hide(list.query.error);
  const undone = new Set(list.all?.map((one) => one.undoes_action_id));
  return (
    <List list={list} what="the record" empty="Nothing was decided yet.">
      {(one) => (
        <li
          key={one.id}
          className="flex flex-col items-start gap-2 border-2 border-ink bg-card p-4"
        >
          <p>
            <Link
              href={`/moderation/${one.case_id}`}
              className="font-medium underline underline-offset-4"
            >
              {DONE[one.action]}
            </Link>{" "}
            <span className="text-soft text-sm">
              {ago(one.created_at)}
              {undone.has(one.id) && " · undone"}
            </span>
          </p>
          {["hide_profile", "lift_hide"].includes(one.action) &&
            one.subject_id && (
              <p>
                <NameOf id={one.subject_id} />
              </p>
            )}
          {one.note && <p className="whitespace-pre-line">{one.note}</p>}
          {["hide_profile", "ban_user"].includes(one.action) &&
            !undone.has(one.id) && <Undo action={one.id} />}
        </li>
      )}
    </List>
  );
}

function Undo({ action }: { action: string }) {
  const queries = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const undoing = useMutation({
    mutationFn: () =>
      api("post", "/v1/moderation/actions/{action_id}/undo", {
        path: { action_id: action },
        body: { note: note.trim() },
      }),
    onSuccess: () => queries.invalidateQueries({ queryKey: ["actions"] }),
  });
  if (!isOpen) {
    return (
      <Button kind="quiet" onClick={() => setOpen(true)}>
        Undo
      </Button>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (note.trim() && !undoing.isPending) undoing.mutate();
      }}
      className="flex w-full flex-col items-start gap-3"
    >
      <div className="w-full">
        <TextArea
          label="Why is it undone?"
          hint="Band memberships, concerts and auditions that ended do not come back."
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      {undoing.isError && (
        <Notice>
          {explain(undoing.error, {
            already_undone: "This was undone already.",
          })}
        </Notice>
      )}
      <Button
        type="submit"
        kind="loud"
        busy={undoing.isPending || !note.trim()}
      >
        Undo it
      </Button>
    </form>
  );
}
