import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/ui/notice";
import { DeleteAccount } from "./delete-account";

export const metadata: Metadata = { title: "Delete your account" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="your account" />}>
      <DeleteAccount />
    </Suspense>
  );
}
