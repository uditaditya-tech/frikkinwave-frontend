"use client";

import { useRouter } from "next/navigation";
import { useName } from "@/profiles/names";
import { actAs, type Mine } from "@/shell/me";
import { SignedIn } from "@/shell/signed-in";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { List } from "@/ui/list";
import { Notice } from "@/ui/notice";
import { ago } from "@/ui/when";
import { type Alert, useAlerts, useMarkRead } from "./queries";
import { sentence, target } from "./words";

export function AlertsPage() {
  return <SignedIn>{(profiles) => <Alerts profiles={profiles} />}</SignedIn>;
}

function Alerts({ profiles }: { profiles: Mine[] }) {
  const alerts = useAlerts();
  const reading = useMarkRead();
  const unread = alerts.pages?.[0].unread_count ?? 0;
  const newest = alerts.all?.[0];
  const known = alerts.all?.filter((one) => sentence(one) !== null);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl">Alerts</h1>
        {unread > 0 && newest && (
          <Button
            busy={reading.isPending}
            onClick={() => reading.mutate({ up_to_seq: newest.seq })}
          >
            Mark all as read
          </Button>
        )}
      </div>
      {reading.isError && <Notice>That did not work. Try again.</Notice>}
      <List
        list={{ ...alerts, all: known }}
        what="your alerts"
        empty="Nothing yet. Invites, answers, comments and changed concerts show up here."
        className="flex flex-col border-ink border-t-2"
      >
        {(one) => (
          <Row
            key={one.seq}
            alert={one}
            about={
              profiles.length > 1
                ? profiles.find((each) => each.id === one.profile_id)
                : undefined
            }
            onOpen={() => {
              // It is about one of your profiles, and only that one can answer.
              if (profiles.some((each) => each.id === one.profile_id))
                actAs(one.profile_id);
              if (!one.read) reading.mutate({ seqs: [one.seq] });
            }}
          />
        )}
      </List>
    </div>
  );
}

function Row({
  alert,
  about,
  onOpen,
}: {
  alert: Alert;
  about: Mine | undefined;
  onOpen: () => void;
}) {
  const router = useRouter();
  const actor = useName(alert.actor?.profile_id);
  const href = target(alert, actor?.handle);
  return (
    <li className={`border-ink border-b-2 ${alert.read ? "" : "bg-card"}`}>
      <button
        type="button"
        onClick={() => {
          onOpen();
          if (href) router.push(href);
        }}
        className="group flex min-h-16 w-full items-center gap-3 px-3 py-3 text-left hover:bg-mustard"
      >
        <Avatar
          name={alert.actor?.display_name ?? "?"}
          url={actor?.avatar_url ?? null}
          size="small"
        />
        <span className="min-w-0 flex-1">
          <span className={alert.read ? "" : "font-medium"}>
            {sentence(alert)}
          </span>
          <span className="block text-soft text-sm group-hover:text-ink">
            {ago(alert.created_at)}
            {about && ` · for ${about.display_name}`}
          </span>
        </span>
        {!alert.read && (
          <span className="size-3 shrink-0 rounded-full bg-red">
            <span className="sr-only">New</span>
          </span>
        )}
      </button>
    </li>
  );
}
