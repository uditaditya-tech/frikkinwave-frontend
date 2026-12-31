"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Answer, api } from "@/api/client";
import { useList } from "@/api/list";

export type Request = Answer<"/v1/membership-requests", "get">["items"][number];
export type JamInvite = Answer<"/v1/jam-invites", "get">["items"][number];
export type Box = "incoming" | "outgoing";

export const REQUEST_WORDS: Record<string, string> = {
  already_member: "They are in the band already.",
  already_pending: "This was asked already, and is waiting for an answer.",
  join_requests_closed: "This band takes no requests right now.",
  rejected_recently: "They said no less than 30 days ago.",
  not_pending: "This was answered or taken back meanwhile.",
};

export function useRequests(acting: string, box: Box) {
  return useList(["requests", acting, box], (cursor, signal) =>
    api("get", "/v1/membership-requests", {
      query: { box, status: "pending", cursor },
      acting,
      signal,
    }),
  );
}

export function useJamInvites(acting: string, box: Box) {
  return useList(["jam-invites", acting, box], (cursor, signal) =>
    api("get", "/v1/jam-invites", { query: { box, cursor }, acting, signal }),
  );
}

type Asked =
  | { kind: "invite" | "join_request" }
  | { kind: "past_member"; past_joined_on: string; past_left_on: string };

/** Invites a musician, asks to join a band, or lists a former member. */
export function useAsking(acting: string, target_profile_id: string) {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (asked: Asked) =>
      api("post", "/v1/membership-requests", {
        body: { ...asked, target_profile_id, share_to_feed: false },
        acting,
      }),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ["requests", acting] });
      queries.invalidateQueries({ queryKey: ["members"] });
    },
  });
}
