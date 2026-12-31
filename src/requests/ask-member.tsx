"use client";

import { explain } from "@/api/explain";
import type { Profile } from "@/profiles/draft";
import type { Mine } from "@/shell/me";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/field";
import { Notice } from "@/ui/notice";
import { sameNames, useForm } from "@/ui/use-form";
import { REQUEST_WORDS, useAsking } from "./queries";

type Props = { acting: Mine; to: Profile };
const PANEL =
  "flex max-w-xl flex-col items-start gap-4 border-2 border-ink bg-card p-4";

export function AskJoin({ acting, to }: Props) {
  const asking = useAsking(acting.id, to.id);
  const isInvite = acting.type === "band";
  if (asking.isSuccess) {
    return (
      <Notice kind="good">
        {asking.data.status === "accepted"
          ? "You both asked the same, so it is settled: welcome to the band!"
          : `Asked. ${to.display_name} has 30 days to answer.`}
      </Notice>
    );
  }
  return (
    <div className={PANEL}>
      <p>
        {isInvite
          ? `${to.display_name} joins ${acting.display_name} once they say yes.`
          : `The admins of ${to.display_name} decide whether ${acting.display_name} can join.`}
      </p>
      {asking.isError && (
        <Notice>{explain(asking.error, REQUEST_WORDS)}</Notice>
      )}
      <Button
        kind="loud"
        busy={asking.isPending}
        onClick={() =>
          asking.mutate({ kind: isInvite ? "invite" : "join_request" })
        }
      >
        {isInvite ? "Send the invite" : "Send the request"}
      </Button>
    </div>
  );
}

type Dates = { past_joined_on: string; past_left_on: string };

function check({ past_joined_on: from, past_left_on: until }: Dates) {
  const today = new Date().toISOString().slice(0, 10);
  let left: string | undefined;
  if (!until) left = "Until when?";
  else if (until > today) left = "That day is still to come";
  else if (from && until < from) left = "That is before they joined";
  return {
    past_joined_on: from ? undefined : "Since when?",
    past_left_on: left,
  };
}

export function AskPast({ acting, to }: Props) {
  const asking = useAsking(acting.id, to.id);
  const { isWrong, props, text } = useForm<Dates>({
    start: { past_joined_on: "", past_left_on: "" },
    check,
    save: (dates) => asking.mutateAsync({ kind: "past_member", ...dates }),
    error: asking.error,
    fromApi: sameNames<Dates>,
  });
  if (asking.isSuccess) {
    return (
      <Notice kind="good">
        Asked. {to.display_name} is listed once they say yes.
      </Notice>
    );
  }
  return (
    <form {...props} className={PANEL} aria-label="List as former member">
      <p>
        When did {to.display_name} play in {acting.display_name}? They are asked
        first.
      </p>
      <div className="flex flex-wrap gap-4">
        <TextField label="From" type="date" {...text("past_joined_on")} />
        <TextField label="Until" type="date" {...text("past_left_on")} />
      </div>
      {asking.isError && !isWrong && (
        <Notice>{explain(asking.error, REQUEST_WORDS)}</Notice>
      )}
      <Button type="submit" kind="loud" busy={asking.isPending}>
        Ask them
      </Button>
    </form>
  );
}
