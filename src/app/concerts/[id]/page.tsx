import type { Metadata } from "next";
import { Suspense } from "react";
import { ConcertPage } from "@/concerts/concert-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Concert" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the concert" />}>
      <ConcertPage />
    </Suspense>
  );
}
