import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "@/search/search-page";
import { Loading } from "@/ui/notice";

export const metadata: Metadata = { title: "Search" };

export default function Page() {
  return (
    <Suspense fallback={<Loading what="the search" />}>
      <SearchPage />
    </Suspense>
  );
}
