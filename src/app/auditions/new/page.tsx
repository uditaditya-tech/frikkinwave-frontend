import type { Metadata } from "next";
import { Suspense } from "react";
import { NewOpportunity } from "@/opportunities/new-opportunity";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Post an audition" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your profiles" />}>
      <NewOpportunity type="audition" />
    </Suspense>
  );
}
