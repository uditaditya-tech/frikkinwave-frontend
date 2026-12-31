import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationPage } from "@/opportunities/application-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Application" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the application" />}>
      <ApplicationPage />
    </Suspense>
  );
}
