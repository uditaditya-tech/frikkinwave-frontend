import type { Metadata } from "next";
import { Suspense } from "react";
import { OpportunityPage } from "@/opportunities/opportunity-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Jam" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the jam" />}>
      <OpportunityPage />
    </Suspense>
  );
}
