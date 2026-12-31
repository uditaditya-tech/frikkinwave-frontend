import type { Metadata } from "next";
import { ButtonLink } from "@/ui/button";

export const metadata: Metadata = { title: "Nothing here" };

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-5xl sm:text-7xl">Wrong venue</h1>
      <p>
        There is nothing at this address. It may have moved, or been deleted.
      </p>
      <ButtonLink href="/">Go to the start</ButtonLink>
    </div>
  );
}
