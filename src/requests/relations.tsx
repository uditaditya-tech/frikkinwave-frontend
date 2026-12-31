"use client";

import { useState } from "react";
import { Report } from "@/moderation/report";
import type { Profile } from "@/profiles/draft";
import type { Mine } from "@/shell/me";
import { useMe } from "@/shell/me";
import { Button, ButtonLink } from "@/ui/button";
import { AskJam } from "./ask-jam";
import { AskJoin, AskPast } from "./ask-member";
import { Block } from "./block";

type What = "invite" | "join" | "past" | "jam" | "block" | "report";
const LABELS: Record<What, string> = {
  invite: "Invite to the band",
  join: "Ask to join",
  past: "List as former member",
  jam: "Ask to jam",
  block: "Block",
  report: "Report",
};

/** What the profile you act as can ask of this one. The API decides again. */
function possible(acting: Mine, profile: Profile): What[] {
  const ways = `${acting.type} ${profile.type}`;
  const all: What[] = [];
  if (ways === "band musician") all.push("invite", "past");
  if (ways === "musician musician") all.push("jam");
  if (ways === "musician band" && profile.band?.accepts_join_requests)
    all.push("join");
  return [...all, "block", "report"];
}

/** On somebody else's page: write to them, ask them something, or keep them away. */
export function Relations({ profile }: { profile: Profile }) {
  const me = useMe();
  const [open, setOpen] = useState<What>();
  const acting = me.state === "signed-in" ? me.acting : undefined;
  if (profile.can_edit) return null; // your own
  const close = () => setOpen(undefined);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ButtonLink href={`/messages/to/${profile.handle}`}>Message</ButtonLink>
        {acting &&
          possible(acting, profile).map((what) => (
            <Button
              key={what}
              kind={["block", "report"].includes(what) ? "quiet" : "plain"}
              aria-expanded={open === what}
              onClick={() => setOpen(open === what ? undefined : what)}
            >
              {LABELS[what]}
            </Button>
          ))}
      </div>
      {acting && open && (
        // Written for one profile, so not kept for another.
        <div key={`${acting.id} ${open}`}>
          {(open === "invite" || open === "join") && (
            <AskJoin acting={acting} to={profile} />
          )}
          {open === "past" && <AskPast acting={acting} to={profile} />}
          {open === "jam" && <AskJam acting={acting} to={profile} />}
          {open === "block" && <Block acting={acting} profile={profile} />}
          {open === "report" && (
            <Report kind="profile" id={profile.id} onClose={close} />
          )}
        </div>
      )}
    </div>
  );
}
