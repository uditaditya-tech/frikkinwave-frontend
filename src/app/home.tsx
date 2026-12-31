"use client";

import { Feed } from "@/feed/feed";
import { useMe } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Landing } from "./landing";

/** The feed, or for visitors what this is about. */
export function Home() {
  const me = useMe();
  // Until it is known who is here, the page is the one for visitors: it is made in advance.
  if (me.state === "visitor" || me.state === "unknown")
    return <Landing isKnown={me.state === "visitor"} />;
  return (
    <ActingAs>{(acting) => <Feed key={acting.id} acting={acting} />}</ActingAs>
  );
}
