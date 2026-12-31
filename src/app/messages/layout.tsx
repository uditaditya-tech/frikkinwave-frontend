import type { Metadata } from "next";
import { Suspense } from "react";
import { Messages } from "@/chat/inbox";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Messages" };

export default function Layout({ children }: LayoutProps<"/messages">) {
  return (
    <Suspense fallback={<Loading what="your messages" />}>
      <Messages>{children}</Messages>
    </Suspense>
  );
}
