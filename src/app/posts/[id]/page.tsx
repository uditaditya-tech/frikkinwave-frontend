import type { Metadata } from "next";
import { Suspense } from "react";
import { PostPage } from "@/social/post-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Post" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the post" />}>
      <PostPage />
    </Suspense>
  );
}
