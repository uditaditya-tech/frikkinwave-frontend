"use client";

import { useEffect } from "react";

/** The name of the tab, once it is known. */
export function useTitle(title: string | undefined): void {
  useEffect(() => {
    if (title) document.title = `${title} · Frikkinwave`;
  }, [title]);
}
