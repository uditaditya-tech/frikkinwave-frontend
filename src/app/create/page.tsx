import type { Metadata } from "next";
import { Suspense } from "react";
import { CreatePost } from "@/social/create-post";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Post something" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your profiles" />}>
      <CreatePost />
    </Suspense>
  );
}
