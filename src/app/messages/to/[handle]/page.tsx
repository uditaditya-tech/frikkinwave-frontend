import type { Metadata } from "next";
import { Suspense } from "react";
import { FirstMessage } from "@/chat/first";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "New message" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the profile" />}>
      <FirstMessage />
    </Suspense>
  );
}
