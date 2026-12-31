"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { api } from "@/api/client";
import { blank, type Draft, type Kind, toCreate } from "@/profiles/draft";
import { ProfileForm } from "@/profiles/form";
import { profileKey } from "@/profiles/queries";
import { KINDS } from "@/shell/kinds";
import { actAs, type Mine } from "@/shell/me";
import { SignedIn } from "@/shell/signed-in";

export function NewProfile() {
  // Next.js keeps a page alive after people leave it. What somebody began to write should be
  // there when they come back, but not the form of a profile that exists by now.
  const [round, setRound] = useState(0);
  const isMade = useRef(false);
  useLayoutEffect(
    () => () => {
      if (isMade.current) setRound((before) => before + 1);
      isMade.current = false;
    },
    [],
  );
  return (
    <SignedIn>
      {(profiles) => (
        <Choose
          key={round}
          profiles={profiles}
          onMade={() => {
            isMade.current = true;
          }}
        />
      )}
    </SignedIn>
  );
}

function Choose({
  profiles,
  onMade,
}: {
  profiles: Mine[];
  onMade: () => void;
}) {
  const isMusician = profiles.some((one) => one.type === "musician");
  const [kind, setKind] = useState<Kind | undefined>(
    profiles.length ? undefined : "musician",
  );
  const router = useRouter();
  const queries = useQueryClient();
  const creating = useMutation({
    mutationFn: (draft: Draft) =>
      api("post", "/v1/profiles", { body: toCreate(draft) }),
    onSuccess: async (made) => {
      onMade();
      queries.setQueryData(profileKey(made.id), made);
      await queries.invalidateQueries({ queryKey: ["my-profiles"] });
      actAs(made.id);
      router.push(`/you/${made.id}`);
    },
  });

  /** One musician for each person, and a band needs its first member. */
  function reason(one: Kind): string | undefined {
    if (one === "musician" && isMusician) return "You have one already";
    if (one === "band" && !isMusician)
      return "Create your musician profile first";
    return undefined;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl sm:text-5xl">
          {profiles.length ? "Create a profile" : "Who are you?"}
        </h1>
        {profiles.length === 0 && (
          <p className="max-w-xl">
            Start with yourself as a musician. If you only run a rehearsal room
            or a venue, choose that. You can add more later.
          </p>
        )}
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">What is it?</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(KINDS) as Kind[]).map((one) => {
            const no = reason(one);
            return (
              <label
                key={one}
                className="flex flex-col gap-1 border-2 border-ink bg-card p-4 has-checked:bg-mustard has-disabled:border-line has-disabled:text-soft has-focus-visible:outline-3 has-focus-visible:outline-teal has-focus-visible:outline-offset-2"
              >
                <input
                  type="radio"
                  name="kind"
                  value={one}
                  checked={kind === one}
                  disabled={Boolean(no)}
                  onChange={() => {
                    creating.reset();
                    setKind(one);
                  }}
                  className="sr-only"
                />
                <span className="font-loud text-xl">{KINDS[one].name}</span>
                <span className="text-sm">{no ?? KINDS[one].about}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {kind && (
        <ProfileForm
          key={kind}
          start={blank(kind)}
          isNew
          save={creating.mutateAsync}
          saving={creating.isPending || creating.isSuccess}
          error={creating.error}
        />
      )}
    </div>
  );
}
