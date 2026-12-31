import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertsPage } from "@/alerts/alerts-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Alerts" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your alerts" />}>
      <AlertsPage />
    </Suspense>
  );
}
