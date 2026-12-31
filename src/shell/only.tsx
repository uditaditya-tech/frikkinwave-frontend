"use client";

import type { ReactNode } from "react";
import { ButtonLink } from "@/ui/button";
import { Notice } from "@/ui/notice";
import { KINDS } from "./kinds";
import type { Mine } from "./me";

/** Some things only one kind of profile can do. */
export function Only({
  kind,
  acting,
  children,
}: {
  kind: Mine["type"];
  acting: Mine;
  children: ReactNode;
}) {
  if (acting.type === kind) return children;
  const name = KINDS[kind].name.toLowerCase();
  return (
    <Notice>
      <p className="mb-3">
        Only a {name} can do this, and you act as {acting.display_name}. Switch
        to your {name} in the menu at the top, or create one.
      </p>
      <ButtonLink href="/new">Create a profile</ButtonLink>
    </Notice>
  );
}
