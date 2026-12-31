"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { batched } from "@/api/batch";
import { type Answer, api } from "@/api/client";
import { Avatar } from "@/ui/avatar";

export type Summary = Answer<"/v1/profiles", "get">["items"][number];

const load = batched<Summary>(100, async (id) => {
  const { items } = await api("get", "/v1/profiles", { query: { id } });
  return new Map(items.map((one) => [one.id, one]));
});

/** Most answers of the API name a profile by its ID. null: hidden, or gone. */
export function useName(id: string | undefined): Summary | null | undefined {
  return useQuery({
    queryKey: ["name", id],
    queryFn: () => load(id as string),
    enabled: id !== undefined,
    staleTime: 5 * 60_000,
  }).data;
}

export function ProfileLink({
  profile,
  className = "font-medium",
}: {
  profile: Pick<Summary, "handle" | "display_name">;
  className?: string;
}) {
  return (
    <Link
      href={`/@${profile.handle}`}
      className={`underline-offset-4 hover:underline ${className}`}
    >
      {profile.display_name}
    </Link>
  );
}

/** A name for an ID. Until it is known there is a gap, so nothing jumps. */
export function NameOf({ id }: { id: string }) {
  const profile = useName(id);
  if (profile) return <ProfileLink profile={profile} />;
  return (
    <span className="text-soft">
      {profile === null ? "Somebody who left" : "…"}
    </span>
  );
}

/** Picture, name, and one line about them. */
export function Person({
  profile,
  children,
}: {
  profile: Summary;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar
        name={profile.display_name}
        url={profile.avatar_url}
        size="small"
      />
      <div className="min-w-0">
        <ProfileLink profile={profile} />
        {children && <p className="text-soft text-sm">{children}</p>}
      </div>
    </div>
  );
}
