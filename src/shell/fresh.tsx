"use client";

import {
  Fragment,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/**
 * Next.js keeps a page alive after people leave it. What somebody began to write should be
 * there when they come back, but not the form of something that exists by now.
 */
export function Fresh({
  children,
}: {
  children: (done: () => void) => ReactNode;
}) {
  const [round, setRound] = useState(0);
  const isDone = useRef(false);
  useLayoutEffect(
    () => () => {
      if (isDone.current) setRound((before) => before + 1);
      isDone.current = false;
    },
    [],
  );
  return (
    <Fragment key={round}>
      {children(() => {
        isDone.current = true;
      })}
    </Fragment>
  );
}
