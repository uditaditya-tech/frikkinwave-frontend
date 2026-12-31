import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 border-2 border-ink bg-card p-6 sm:p-10">
      <h1 className="text-4xl">Come in</h1>
      {/* The address is only known in the browser. */}
      <Suspense>
        <SignIn />
      </Suspense>
    </div>
  );
}
