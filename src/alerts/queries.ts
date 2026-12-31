"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Answer, api } from "@/api/client";
import { useList } from "@/api/list";
import { newestSeen } from "./live";

export type Alert = Answer<"/v1/notifications", "get">["items"][number];
export const ALERTS = ["alerts"];

/** Of the person, for all their profiles. */
export function useAlerts() {
  return useList(ALERTS, (cursor, signal) =>
    api("get", "/v1/notifications", {
      query: { cursor, min_seq: newestSeen() },
      signal,
    }),
  );
}

export function useMarkRead() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (which: { seqs: number[] } | { up_to_seq: number }) =>
      api("post", "/v1/notifications/read", { body: which }),
    onSuccess: () => queries.invalidateQueries({ queryKey: ALERTS }),
  });
}
