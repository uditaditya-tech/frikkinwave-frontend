import type { Metadata } from "next";
import { Suspense } from "react";
import { NewOpportunity } from "@/opportunities/new-opportunity";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Look for people to jam with" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your profiles" />}>
      <NewOpportunity type="jam" />
    </Suspense>
  );
}
