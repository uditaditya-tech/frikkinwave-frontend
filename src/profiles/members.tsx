"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { type Answer, api } from "@/api/client";
import { explain } from "@/api/explain";
import { useList } from "@/api/list";
import { useMe } from "@/shell/me";
import { Button } from "@/ui/button";
import { Confirm } from "@/ui/confirm";
import { List } from "@/ui/list";
import { Notice } from "@/ui/notice";
import { Picker } from "@/ui/picker";
import type { Profile } from "./draft";
import { Person } from "./names";
import { useCatalog } from "./queries";

type Member = Answer<"/v1/bands/{band_id}/members", "get">["items"][number];

export function Members({ band }: { band: Profile }) {
  const isShown = band.band?.show_past_members;
  return (
    <>
      <MemberList band={band} state="active" title="Members" />
      {(isShown || band.can_edit) && (
        <MemberList
          band={band}
          state="past"
          title={`They played here before${isShown ? "" : " (only admins see this)"}`}
        />
      )}
    </>
  );
}

function MemberList({
  band,
  state,
  title,
}: {
  band: Profile;
  state: "active" | "past";
  title: string;
}) {
  const me = useMe();
  const mine = me.state === "signed-in" ? me.profiles.map((one) => one.id) : [];
  const members = useList(["members", band.id, state], (cursor, signal) =>
    api("get", "/v1/bands/{band_id}/members", {
      path: { band_id: band.id },
      query: { state, cursor },
      signal,
    }),
  );
  return (
    <List
      list={members}
      what="the members"
      title={title}
      empty={state === "active" && "Nobody."}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {(one) => (
        <li key={`${one.musician.id} ${one.joined_at}`} className="min-w-0">
          <Person profile={one.musician}>
            {[
              one.instruments.map((each) => each.name).join(", "),
              state === "active" && one.is_admin && "admin",
            ]
              .filter(Boolean)
              .join(" · ")}
          </Person>
          {state === "active" &&
            (band.can_edit || mine.includes(one.musician.id)) && (
              <Manage
                band={band}
                member={one}
                isMe={mine.includes(one.musician.id)}
              />
            )}
        </li>
      )}
    </List>
  );
}

const WORDS = {
  last_admin: "Somebody has to be admin. Make another member admin first.",
};

/** For admins, and for members about themselves. */
function Manage({
  band,
  member,
  isMe,
}: {
  band: Profile;
  member: Member;
  isMe: boolean;
}) {
  const [isOpen, setOpen] = useState(false);
  const queries = useQueryClient();
  const { musician, is_admin } = member;
  const path = { band_id: band.id, musician_id: musician.id };
  const changed = async () => {
    await Promise.all([
      queries.invalidateQueries({ queryKey: ["members", band.id] }),
      // You may just have lost, or given yourself, the right to change it.
      queries.invalidateQueries({ queryKey: ["profile-page", band.handle] }),
      queries.invalidateQueries({ queryKey: ["my-profiles"] }),
    ]);
  };
  const changing = useMutation({
    mutationFn: (body: { is_admin?: boolean; instrument_ids?: string[] }) =>
      api("patch", "/v1/bands/{band_id}/members/{musician_id}", { path, body }),
    onSuccess: changed,
  });
  const ending = useMutation({
    mutationFn: () =>
      api("delete", "/v1/bands/{band_id}/members/{musician_id}", { path }),
    onSuccess: changed,
  });
  const error = changing.error ?? ending.error;
  return (
    <div className="mt-1">
      <Button
        kind="quiet"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        Change<span className="sr-only"> {musician.display_name}</span>
      </Button>
      {isOpen && (
        <div className="flex flex-col items-start gap-4 border-2 border-ink bg-card p-4">
          <Plays
            key={member.instruments.map((one) => one.id).join()}
            member={member}
            busy={changing.isPending}
            onSave={(instrument_ids) => changing.mutate({ instrument_ids })}
          />
          {band.can_edit && (
            <Button
              busy={changing.isPending}
              onClick={() => changing.mutate({ is_admin: !is_admin })}
            >
              {is_admin ? "No longer admin" : "Make admin"}
            </Button>
          )}
          <Confirm
            label={isMe ? "Leave the band" : "Remove from the band"}
            question={
              isMe
                ? `Leave ${band.display_name}? If you are the only admin, whoever is there longest takes over.`
                : `Remove ${musician.display_name} from ${band.display_name}?`
            }
            yes={isMe ? "Yes, leave" : "Yes, remove them"}
            busy={ending.isPending}
            onYes={() => ending.mutate()}
          />
          {error && <Notice>{explain(error, WORDS)}</Notice>}
        </div>
      )}
    </div>
  );
}

function Plays({
  member,
  busy,
  onSave,
}: {
  member: Member;
  busy: boolean;
  onSave: (ids: string[]) => void;
}) {
  const { instruments } = useCatalog();
  const [chosen, setChosen] = useState(member.instruments);
  const ids = chosen.map((one) => one.id);
  const isSame = ids.join() === member.instruments.map((one) => one.id).join();
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <div className="w-full">
        <Picker
          label="Plays in this band"
          all={instruments}
          chosen={chosen}
          most={20}
          onAdd={(one) => setChosen([...chosen, one])}
          onRemove={(id) => setChosen(chosen.filter((one) => one.id !== id))}
        />
      </div>
      {!isSame && (
        <Button busy={busy} onClick={() => onSave(ids)}>
          Save
        </Button>
      )}
    </div>
  );
}
