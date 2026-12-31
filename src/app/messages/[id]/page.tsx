import type { Metadata } from "next";
import { Suspense } from "react";
import { TalkPage } from "@/chat/talk";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the conversation" />}>
      <TalkPage />
    </Suspense>
  );
}
