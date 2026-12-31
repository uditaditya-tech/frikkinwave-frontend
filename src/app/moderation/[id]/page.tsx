import type { Metadata } from "next";
import { Suspense } from "react";
import { CasePage } from "@/moderation/case";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Case" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the case" />}>
      <CasePage />
    </Suspense>
  );
}
