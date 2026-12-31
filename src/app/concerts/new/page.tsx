import type { Metadata } from "next";
import { Suspense } from "react";
import { NewConcert } from "@/concerts/new-concert";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Announce a concert" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your profiles" />}>
      <NewConcert />
    </Suspense>
  );
}
