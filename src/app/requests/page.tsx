import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestsPage } from "@/requests/requests-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Requests" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your requests" />}>
      <RequestsPage />
    </Suspense>
  );
}
