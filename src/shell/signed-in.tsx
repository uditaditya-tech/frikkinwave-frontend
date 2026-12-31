"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { Button } from "@/ui/button";
import { Loading, Notice } from "@/ui/notice";
import { type Mine, useMe } from "./me";

/** A page for people who are signed in. Others go to sign-in, and come back afterwards. */
export function SignedIn({
  children,
}: {
  children: (profiles: Mine[]) => ReactNode;
}) {
  const me = useMe();
  const router = useRouter();
  const here = usePathname();
  useEffect(() => {
    if (me.state === "visitor")
      router.replace(`/sign-in?return_to=${encodeURIComponent(here)}`);
  }, [me.state, router, here]);

  if (me.state === "signed-in") return children(me.profiles);
  if (me.state === "failed") {
    return (
      <Notice>
        <p className="mb-3">Frikkinwave can’t be reached right now.</p>
        <Button onClick={() => me.again()}>Try again</Button>
      </Notice>
    );
  }
  return <Loading what="your profiles" />;
}
