import type { Metadata } from "next";
import { Suspense } from "react";
import { ModerationPage } from "@/moderation/cases";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Moderation" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the cases" />}>
      <ModerationPage />
    </Suspense>
  );
}
