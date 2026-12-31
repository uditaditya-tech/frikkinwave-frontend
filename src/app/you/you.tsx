"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api, signOut } from "@/api/client";
import { sessionChanged } from "@/api/session";
import { countryName } from "@/profiles/countries";
import { Blocked } from "@/requests/block";
import { KINDS } from "@/shell/kinds";
import { actAs, type Mine, useMe } from "@/shell/me";
import { SignedIn } from "@/shell/signed-in";
import { Avatar } from "@/ui/avatar";
import { Button, ButtonLink } from "@/ui/button";
import { Loading, Notice } from "@/ui/notice";

export function You() {
  return <SignedIn>{(profiles) => <Profiles profiles={profiles} />}</SignedIn>;
}

function Profiles({ profiles }: { profiles: Mine[] }) {
  const router = useRouter();
  const isNew = profiles.length === 0;
  useEffect(() => {
    if (isNew) router.replace("/new"); // nothing works without a profile
  }, [isNew, router]);
  if (isNew) return <Loading what="your first profile" />;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl">Your profiles</h1>
        <ButtonLink href="/new" kind="loud">
          Create a profile
        </ButtonLink>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {profiles.map((one) => (
          <Card key={one.id} profile={one} />
        ))}
      </ul>
      <BlockedHere />
      <Account />
    </div>
  );
}

function Card({ profile }: { profile: Mine }) {
  const me = useMe();
  const isActing = me.state === "signed-in" && me.acting?.id === profile.id;
  return (
    <li className="flex min-w-0 flex-col gap-4 border-2 border-ink bg-card p-5">
      <div className="flex items-center gap-4">
        <Avatar name={profile.display_name} url={profile.avatar_url} />
        <div className="min-w-0">
          <h2 className="truncate text-2xl">{profile.display_name}</h2>
          <p className="text-soft text-sm">
            {KINDS[profile.type].name} · {profile.city},{" "}
            {countryName(profile.country)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <ButtonLink href={`/you/${profile.id}`}>
          Edit<span className="sr-only"> {profile.display_name}</span>
        </ButtonLink>
        {isActing ? (
          <p className="font-medium">You act as this one</p>
        ) : (
          <Button kind="quiet" onClick={() => actAs(profile.id)}>
            Act as {profile.display_name}
          </Button>
        )}
      </div>
    </li>
  );
}

function BlockedHere() {
  const me = useMe();
  const acting = me.state === "signed-in" ? me.acting : undefined;
  return acting ? <Blocked key={acting.id} acting={acting} /> : null;
}

function Account() {
  const account = useQuery({
    queryKey: ["account"],
    queryFn: ({ signal }) => api("get", "/v1/me", { signal }),
  });
  const leaving = useMutation({
    mutationFn: () => signOut(true),
    onSuccess: sessionChanged,
  });
  return (
    <section className="flex flex-col items-start gap-3 border-ink border-t-2 pt-6">
      <h2 className="text-2xl">Account</h2>
      {account.data && (
        <p>
          Signed in as{" "}
          <span className="font-medium break-all">{account.data.email}</span>.
          Only you see this address.
        </p>
      )}
      <Button onClick={() => leaving.mutate()} busy={leaving.isPending}>
        Sign out everywhere
      </Button>
      <p className="text-soft text-sm">
        Other devices may keep working for up to 15 minutes.
      </p>
      {leaving.isError && <Notice>That did not work. Try again.</Notice>}
      <ButtonLink href="/you/delete" kind="quiet">
        Delete your account
      </ButtonLink>
    </section>
  );
}
