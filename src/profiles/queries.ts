"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";

export const profileKey = (id: string) => ["profile", id];

export function useProfile(id: string) {
  return useQuery({
    queryKey: profileKey(id),
    queryFn: ({ signal }) =>
      api("get", "/v1/profiles/{profile_id}", {
        path: { profile_id: id },
        signal,
      }),
    // A new picture is being checked. That takes a few seconds.
    refetchInterval: ({ state }) =>
      state.data?.avatar_upload?.status === "processing" ? 1500 : false,
  });
}

/** Instruments and genres. They hardly ever change. */
export function useCatalog() {
  const instruments = useQuery({
    queryKey: ["instruments"],
    queryFn: ({ signal }) => api("get", "/v1/instruments", { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });
  const genres = useQuery({
    queryKey: ["genres"],
    queryFn: ({ signal }) => api("get", "/v1/genres", { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });
  return {
    instruments: instruments.data?.items ?? [],
    genres: genres.data?.items ?? [],
  };
}
