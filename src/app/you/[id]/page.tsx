import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/ui/notice";
import { EditProfile } from "./edit-profile";

export const metadata: Metadata = { title: "Edit profile" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the profile" />}>
      <EditProfile />
    </Suspense>
  );
}
