import type { Metadata } from "next";
import { ButtonLink } from "@/ui/button";

export const metadata: Metadata = { title: "Account deleted" };

export default function Page() {
  return (
    <div className="flex max-w-xl flex-col items-start gap-6">
      <h1 className="text-4xl sm:text-5xl">Your account is deleted</h1>
      <p>
        Nobody can see your profiles any more. In 30 days everything about you
        is erased. Thank you for the music.
      </p>
      <ButtonLink href="/">To the first page</ButtonLink>
    </div>
  );
}
