"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "@/shell/me";
import { ButtonLink } from "@/ui/button";

const REASONS = [
  [
    "Find your people",
    "A drummer in Noida, a cellist in Berlin. Search by what they play and where.",
  ],
  [
    "Audition",
    "Bands say who they need. You send your recordings, and join with one tap.",
  ],
  [
    "Play tonight",
    "Jams, rehearsal rooms and concerts near you, and a reminder the day before.",
  ],
];

/** For visitors. Whoever is signed in goes on to their own page. */
export function Landing() {
  const me = useMe();
  const router = useRouter();
  useEffect(() => {
    if (me.state === "signed-in") router.replace("/you");
  }, [me.state, router]);

  return (
    <div className="flex flex-col gap-12">
      <section className="relative overflow-hidden border-2 border-ink bg-red px-6 py-14 text-card sm:px-12 sm:py-24">
        <div
          aria-hidden="true"
          className="absolute -right-40 -bottom-48 size-80 sm:-right-24 sm:-bottom-24 rounded-full bg-ink"
        >
          <div className="absolute inset-24 rounded-full bg-mustard" />
        </div>
        <div className="relative flex max-w-2xl flex-col items-start gap-6">
          <h1 className="text-5xl sm:text-7xl">
            Your next band is looking for you
          </h1>
          <p className="max-w-md text-lg">
            Frikkinwave is where musicians, bands, rehearsal rooms and venues
            find each other.
          </p>
          {me.state !== "signed-in" && (
            <ButtonLink href="/sign-in">Join with Google</ButtonLink>
          )}
        </div>
      </section>
      <ul className="grid gap-8 sm:grid-cols-3">
        {REASONS.map(([title, text]) => (
          <li key={title} className="border-ink border-t-2 pt-4">
            <h2 className="mb-2 text-2xl">{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
