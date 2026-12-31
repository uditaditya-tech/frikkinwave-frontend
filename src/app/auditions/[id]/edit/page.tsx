import type { Metadata } from "next";
import { Suspense } from "react";
import { EditOpportunity } from "@/opportunities/edit-opportunity";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Edit audition" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the audition" />}>
      <EditOpportunity />
    </Suspense>
  );
}
