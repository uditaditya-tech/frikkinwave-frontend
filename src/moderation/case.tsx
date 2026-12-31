"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { type Answer, api } from "@/api/client";
import { explain } from "@/api/explain";
import { NameOf } from "@/profiles/names";
import { SignedIn } from "@/shell/signed-in";
import { Button } from "@/ui/button";
import { Select, TextArea } from "@/ui/field";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { ago } from "@/ui/when";
import { DONE, reasons } from "./cases";

type Full = Answer<"/v1/moderation/cases/{case_id}", "get">;
type Choice = "dismiss" | "remove_content" | "hide_profile" | "ban_user";

export function CasePage() {
  const { id } = useParams<{ id: string }>();
  return <SignedIn>{() => <Opened key={id} id={id} />}</SignedIn>;
}

function Opened({ id }: { id: string }) {
  const found = useQuery({
    queryKey: ["case", id],
    queryFn: ({ signal }) =>
      api("get", "/v1/moderation/cases/{case_id}", {
        path: { case_id: id },
        signal,
      }),
  });
  return (
    <Load query={found} what="the case">
      {(data) => <Shown one={data} />}
    </Load>
  );
}

function Shown({ one }: { one: Full }) {
  const pictures = one.evidence?.image_urls.filter((url) =>
    url.startsWith("https://"),
  );
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div>
        <Link href="/moderation" className="underline underline-offset-4">
          All cases
        </Link>
        <h1 className="mt-2 text-4xl sm:text-5xl">
          A reported {one.target_type}
        </h1>
        <p className="mt-2">
          By <NameOf id={one.owner_profile_id} /> · reported {one.report_count}{" "}
          {one.report_count === 1 ? "time" : "times"}, first{" "}
          {ago(one.created_at)}
        </p>
        <p className="font-medium">{reasons(one)}</p>
      </div>
      <section className="border-2 border-ink bg-card p-4">
        <h2 className="mb-3 text-2xl">When it was reported</h2>
        {one.evidence ? (
          <>
            <p className="whitespace-pre-line">
              {one.evidence.text || "No text."}
            </p>
            {pictures?.map((url) => (
              // biome-ignore lint/performance/noImgElement: small already, see ui/avatar.tsx
              <img
                key={url}
                src={url}
                alt="Reported"
                className="mt-3 max-h-96 border-2 border-ink"
              />
            ))}
          </>
        ) : (
          <p className="text-soft">It was cleared after the decision.</p>
        )}
        {one.target_type === "post" && (
          <Link
            href={`/posts/${one.target_id}`}
            className="mt-3 inline-block underline underline-offset-4"
          >
            Open the post
          </Link>
        )}
      </section>
      {one.notes.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl">What people wrote</h2>
          <ul className="flex flex-col gap-3">
            {one.notes.map((note, index) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: two people can write the same
                key={index}
                className="whitespace-pre-line border-ink border-l-4 pl-3"
              >
                {note}
              </li>
            ))}
          </ul>
        </section>
      )}
      {one.decision ? (
        <Notice kind="good">
          <p className="font-medium">
            {DONE[one.decision.action]}, {ago(one.decision.created_at)}
          </p>
          {one.decision.note && (
            <p className="whitespace-pre-line">{one.decision.note}</p>
          )}
        </Notice>
      ) : (
        <Decide one={one} />
      )}
    </div>
  );
}

function Decide({ one }: { one: Full }) {
  const queries = useQueryClient();
  const [action, setAction] = useState<Choice | "">("");
  const [user, setUser] = useState(one.controllers[0] ?? "");
  const [note, setNote] = useState("");
  const [wrong, setWrong] = useState<{ action?: string; note?: string }>({});
  const deciding = useMutation({
    mutationFn: (chosen: Choice) =>
      api("post", "/v1/moderation/cases/{case_id}/decide", {
        path: { case_id: one.id },
        body: {
          action: chosen,
          note: note.trim(),
          user_id: chosen === "ban_user" ? user : undefined,
        },
      }),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ["case", one.id] });
      queries.invalidateQueries({ queryKey: ["cases"] });
      queries.invalidateQueries({ queryKey: ["actions"] });
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (deciding.isPending || deciding.isSuccess) return;
    if (!action) return setWrong({ action: "Choose one" });
    if (action === "ban_user" && !note.trim())
      return setWrong({ note: "A ban needs a reason" });
    deciding.mutate(action);
  }
  return (
    <form
      onSubmit={submit}
      aria-label="Decide"
      className="flex flex-col gap-5 border-ink border-t-2 pt-6"
    >
      <Select
        label="What happens with it?"
        value={action}
        error={wrong.action}
        onChange={(event) => {
          setAction(event.target.value as Choice | "");
          setWrong({});
        }}
      >
        <option value="">Choose one</option>
        <option value="dismiss">Nothing: it can stay</option>
        {one.target_type !== "profile" && (
          <option value="remove_content">
            Remove the {one.target_type} for good
          </option>
        )}
        <option value="hide_profile">Hide the whole profile</option>
        {one.controllers.length > 0 && (
          <option value="ban_user">Ban the person behind it</option>
        )}
      </Select>
      {action === "ban_user" && one.controllers.length > 1 && (
        <Select
          label="Whom? Several people run this profile."
          value={user}
          onChange={(event) => setUser(event.target.value)}
        >
          {one.controllers.map((each) => (
            <option key={each} value={each}>
              {each}
            </option>
          ))}
        </Select>
      )}
      <TextArea
        label={action === "ban_user" ? "Why?" : "Why? (optional)"}
        hint="Only moderators read this."
        maxLength={1000}
        value={note}
        error={wrong.note}
        onChange={(event) => {
          setNote(event.target.value);
          setWrong({});
        }}
      />
      {deciding.isError && (
        <Notice>
          {explain(deciding.error, {
            already_decided:
              "Another moderator has decided this meanwhile. Load the page again.",
            is_moderator: "Moderators can’t be banned here.",
            not_a_controller:
              "They do not run this profile any more. Load the page again.",
          })}
        </Notice>
      )}
      <div>
        <Button
          type="submit"
          kind="loud"
          busy={deciding.isPending || deciding.isSuccess}
        >
          {deciding.isPending ? "Deciding …" : "Decide"}
        </Button>
      </div>
    </form>
  );
}
