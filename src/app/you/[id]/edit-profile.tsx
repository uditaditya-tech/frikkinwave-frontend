"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notFound, useParams } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { api, Refused } from "@/api/client";
import {
  type Draft,
  fromProfile,
  type Profile,
  toUpdate,
} from "@/profiles/draft";
import { ProfileForm } from "@/profiles/form";
import { Picture } from "@/profiles/picture";
import { profileKey, useProfile } from "@/profiles/queries";
import { KINDS } from "@/shell/kinds";
import { SignedIn } from "@/shell/signed-in";
import { Button, ButtonLink } from "@/ui/button";
import { Loading, Notice } from "@/ui/notice";

export function EditProfile() {
  const { id } = useParams<{ id: string }>();
  return <SignedIn>{() => <Load key={id} id={id} />}</SignedIn>;
}

function Load({ id }: { id: string }) {
  const { data, error, refetch } = useProfile(id);
  if (data) return data.can_edit ? <Edit profile={data} /> : notFound();
  if (error instanceof Refused && error.status === 404) notFound();
  if (error) {
    return (
      <Notice>
        <p className="mb-3">This profile can’t be loaded right now.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </Notice>
    );
  }
  return <Loading what="the profile" />;
}

/** Saves over `base`, the profile as this form was filled from it. */
async function update(base: Profile, draft: Draft): Promise<Profile> {
  const path = { profile_id: base.id };
  const send = (version: number) =>
    api("patch", "/v1/profiles/{profile_id}", {
      path,
      body: toUpdate(draft, version),
    });
  try {
    return await send(base.version);
  } catch (error) {
    if (!(error instanceof Refused) || error.code !== "version_conflict")
      throw error;
    // A new picture raises the version too. That is nobody else's edit, so it goes on.
    const now = await api("get", "/v1/profiles/{profile_id}", { path });
    if (JSON.stringify(fromProfile(now)) !== JSON.stringify(fromProfile(base)))
      throw error;
    return await send(now.version);
  }
}

function Edit({ profile }: { profile: Profile }) {
  const queries = useQueryClient();
  // Not `profile`: that one changes under the form while a picture is being checked.
  const [base, setBase] = useState(profile);
  const isSaved = useRef(false);
  const saving = useMutation({
    mutationFn: (draft: Draft) => update(base, draft),
    onSuccess: async (saved) => {
      setBase(saved);
      isSaved.current = true;
      queries.setQueryData(profileKey(profile.id), saved);
      await queries.invalidateQueries({ queryKey: ["my-profiles"] });
    },
  });
  // The page stays alive after people leave it, but "Saved." is old news when they return.
  const { reset } = saving;
  useLayoutEffect(
    () => () => {
      if (isSaved.current) reset();
      isSaved.current = false;
    },
    [reset],
  );
  const loading = useMutation({
    mutationFn: () =>
      api("get", "/v1/profiles/{profile_id}", {
        path: { profile_id: profile.id },
      }),
    onSuccess: (now) => {
      queries.setQueryData(profileKey(profile.id), now);
      setBase(now);
      saving.reset();
    },
  });
  const isOld =
    saving.error instanceof Refused && saving.error.code === "version_conflict";

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-soft">{KINDS[profile.type].name}</p>
        <h1 className="break-words text-4xl sm:text-5xl">
          {profile.display_name}
        </h1>
      </div>
      <Picture profile={profile} />
      <ProfileForm
        key={base.version}
        start={fromProfile(base)}
        isNew={false}
        save={saving.mutateAsync}
        saving={saving.isPending}
        error={saving.error}
        onEdit={() => saving.isSuccess && reset()}
        problem={
          isOld && (
            <>
              <p className="mb-3">
                Somebody changed this profile while you were editing, so nothing
                was saved. Load their version, then make your changes again.
              </p>
              <Button onClick={() => loading.mutate()} busy={loading.isPending}>
                Load their version
              </Button>
              {loading.isError && (
                <p className="mt-3">That did not work. Try again.</p>
              )}
            </>
          )
        }
      />
      {saving.isSuccess && <Notice kind="good">Saved.</Notice>}
      <div>
        <ButtonLink href="/you" kind="quiet">
          Back to your profiles
        </ButtonLink>
      </div>
    </div>
  );
}
