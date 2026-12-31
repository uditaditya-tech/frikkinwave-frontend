import type { Metadata } from "next";
import { Suspense } from "react";
import { EditConcert } from "@/concerts/edit-concert";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Edit concert" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the concert" />}>
      <EditConcert />
    </Suspense>
  );
}
