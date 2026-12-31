import type { Metadata } from "next";
import { Suspense } from "react";
import { EditOpportunity } from "@/opportunities/edit-opportunity";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Edit jam" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the jam" />}>
      <EditOpportunity />
    </Suspense>
  );
}
