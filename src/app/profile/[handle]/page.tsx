import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfilePage } from "@/profiles/profile-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the profile" />}>
      <ProfilePage />
    </Suspense>
  );
}
