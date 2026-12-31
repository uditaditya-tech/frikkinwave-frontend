"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef } from "react";
import { api } from "@/api/client";
import { Avatar } from "@/ui/avatar";
import type { Profile } from "./draft";
import { profileKey } from "./queries";

const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type ImageType = (typeof TYPES)[number];
const MOST = 10 * 1024 * 1024;

class Unusable extends Error {}

/** Storage is sometimes busy for a moment. Sending the same file again is harmless. */
async function put(
  url: string,
  headers: Record<string, string>,
  file: File,
): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers,
        body: file,
        signal: AbortSignal.timeout(60_000),
      });
      if (response.ok) return;
      if (response.status < 500)
        throw new Unusable("The picture was not accepted.");
    } catch (error) {
      if (error instanceof Unusable) throw error;
    }
    if (attempt === 3) throw new Error("storage");
    await new Promise((done) => setTimeout(done, attempt * 1000));
  }
}

/** The browser sends the file straight to storage. It is shown once it has been checked. */
export function Picture({ profile }: { profile: Profile }) {
  const id = useId();
  const queries = useQueryClient();
  const profile_id = profile.id;
  const sending = useMutation({
    mutationFn: async (file: File) => {
      if (!TYPES.includes(file.type as ImageType)) {
        throw new Unusable("Choose a JPEG, PNG or WebP picture.");
      }
      if (file.size > MOST)
        throw new Unusable("That picture is larger than 10 MB.");
      const body = {
        content_type: file.type as ImageType,
        size_bytes: file.size,
      };
      const path = { profile_id };
      const link = await api(
        "post",
        "/v1/profiles/{profile_id}/avatar-uploads",
        { path, body },
      );
      await put(link.upload_url, link.headers, file);
      await api(
        "post",
        "/v1/profiles/{profile_id}/avatar-uploads/{upload_id}/complete",
        {
          path: { profile_id, upload_id: link.upload_id },
        },
      );
    },
    onSuccess: () =>
      queries.invalidateQueries({ queryKey: profileKey(profile_id) }),
  });

  // The header and the list of profiles show the picture too.
  const shown = useRef(profile.avatar_url);
  useEffect(() => {
    if (shown.current === profile.avatar_url) return;
    shown.current = profile.avatar_url;
    queries.invalidateQueries({ queryKey: ["my-profiles"] });
  }, [profile.avatar_url, queries]);

  const upload = profile.avatar_upload;
  const isBusy = sending.isPending || upload?.status === "processing";
  let said = "";
  if (sending.isPending) said = "Sending your picture …";
  else if (sending.isError) {
    said =
      sending.error instanceof Unusable
        ? sending.error.message
        : "The picture could not be sent. Try again.";
  } else if (upload?.status === "processing") said = "Checking your picture …";
  else if (upload?.status === "rejected") {
    said =
      upload.reject_reason === "moderation"
        ? "That picture can’t be shown here. Choose another one."
        : "That file could not be read as a picture. Choose another one.";
  } else if (sending.isSuccess) said = "Your new picture is there.";

  return (
    <div className="flex items-center gap-5">
      <Avatar
        name={profile.display_name}
        url={profile.avatar_url}
        size="large"
      />
      <div className="flex flex-col items-start gap-2">
        <input
          id={id}
          type="file"
          accept={TYPES.join()}
          disabled={isBusy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ""; // so that the same file can be chosen again
            if (file) sending.mutate(file);
          }}
          className="peer sr-only"
        />
        <label
          htmlFor={id}
          className="inline-flex min-h-11 items-center border-2 border-ink bg-card px-5 py-2 font-medium peer-disabled:opacity-60 peer-focus-visible:outline-3 peer-focus-visible:outline-teal peer-focus-visible:outline-offset-2"
        >
          {profile.avatar_url ? "Change picture" : "Add a picture"}
        </label>
        <p aria-live="polite" className="text-sm">
          {said}
        </p>
      </div>
    </div>
  );
}
