"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { isUnknown, look, useReach } from "@/api/reach";
import { Landing } from "@/app/landing";
import { Button, ButtonLink } from "@/ui/button";
import { Notice } from "@/ui/notice";

const AGAIN = 30_000;

/** Says that the servers are off, instead of letting every part of the page fail by itself. */
export function Curtain({ children }: { children: ReactNode }) {
  const reach = useReach();
  const queries = useQueryClient();
  const before = useRef(reach);

  useEffect(() => {
    if (isUnknown()) look();
  }, []);

  useEffect(() => {
    if (before.current !== "on" && reach === "on") {
      queries.refetchQueries({
        predicate: (query) => query.state.status === "error",
      });
    }
    before.current = reach;
    if (reach === "on") return;
    let timer: ReturnType<typeof setTimeout>;
    // Not everybody at the same moment, or the servers would begin with a rush.
    const later = () => {
      timer = setTimeout(
        async () => {
          if (document.visibilityState === "visible") await look();
          later();
        },
        AGAIN * (0.5 + Math.random()),
      );
    };
    later();
    return () => clearTimeout(timer);
  }, [reach, queries]);

  // The page keeps its place here while the connection is lost, so what somebody is writing
  // stays where it is.
  return (
    <>
      {reach === "lost" && (
        <div className="mb-8">
          <Notice>
            <p className="mb-3">
              Frikkinwave can’t be reached right now, so nothing can be saved.
              Stay on this page to keep what you wrote.
            </p>
            <LookAgain />
          </Notice>
        </div>
      )}
      {reach === "off" ? <Dark>{children}</Dark> : children}
    </>
  );
}

function Dark({ children }: { children: ReactNode }) {
  const path = usePathname();
  // It needs no server, and people must always be able to read it.
  if (path === "/privacy") return children;
  const isHome = path === "/";
  const Title = isHome ? "h2" : "h1";
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col items-start gap-5" role="status">
        <Title className="text-5xl">The stage is dark</Title>
        <p className="max-w-xl">
          Frikkinwave’s servers are switched on only for rehearsals and demos,
          and right now they are off. Nothing is lost. This page opens by itself
          as soon as they are back.
        </p>
        <div className="flex flex-wrap gap-3">
          <LookAgain />
          {!isHome && <ButtonLink href="/">What is Frikkinwave?</ButtonLink>}
        </div>
      </section>
      {isHome && <Landing isKnown={false} />}
    </div>
  );
}

function LookAgain() {
  const [isLooking, setLooking] = useState(false);
  return (
    <Button
      busy={isLooking}
      onClick={async () => {
        setLooking(true);
        await look();
        setLooking(false);
      }}
    >
      {isLooking ? "Looking …" : "Look again"}
    </Button>
  );
}
