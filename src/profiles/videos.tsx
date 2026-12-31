"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import { type Answer, api } from "@/api/client";
import { explain } from "@/api/explain";
import { Button } from "@/ui/button";
import { Checkbox, TextField } from "@/ui/field";
import { More } from "@/ui/more";
import { Notice } from "@/ui/notice";
import { sameNames, useForm } from "@/ui/use-form";

type Shown = Pick<
  Answer<"/v1/musicians/{profile_id}/videos", "get">["items"][number],
  "youtube_video_id" | "title"
>;

/** YouTube is only asked for anything once somebody presses play. */
export function Video({ video }: { video: Shown }) {
  const [isPlaying, setPlaying] = useState(false);
  const id = encodeURIComponent(video.youtube_video_id);
  return (
    <div className="aspect-video w-full border-2 border-ink bg-ink text-card">
      {isPlaying ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={video.title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          // YouTube does not play without knowing which site shows it.
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="flex size-full flex-col items-center justify-center gap-3 p-4 text-center"
        >
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center bg-red text-2xl"
          >
            ▶
          </span>
          <span className="line-clamp-3 font-loud text-xl">
            <span className="sr-only">Play </span>
            {video.title}
          </span>
          <span className="text-sm">Plays from YouTube</span>
        </button>
      )}
    </div>
  );
}

function useVideos(musician: string) {
  return useInfiniteQuery({
    queryKey: ["videos", musician],
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/musicians/{profile_id}/videos", {
        path: { profile_id: musician },
        query: { cursor: pageParam, limit: 12 },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });
}

/** On the public page. Nothing at all if there are none. */
export function Videos({ musician }: { musician: string }) {
  const videos = useVideos(musician);
  const all = videos.data?.pages.flatMap((page) => page.items) ?? [];
  if (all.length === 0) return null;
  return (
    <section>
      <h2 className="mb-4 text-2xl">Videos</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {all.map((one) => (
          <li key={one.id} className="min-w-0">
            <Video video={one} />
          </li>
        ))}
      </ul>
      <More
        has={videos.hasNextPage}
        loading={videos.isFetchingNextPage}
        failed={videos.isFetchNextPageError}
        load={videos.fetchNextPage}
      />
    </section>
  );
}

type Draft = { url: string; title: string; share_to_feed: boolean };
const BLANK: Draft = { url: "", title: "", share_to_feed: true };

function check(draft: Draft) {
  return {
    url: draft.url.trim() ? undefined : "Paste a link from YouTube",
    title: draft.title.trim() ? undefined : "A title is needed",
  };
}

export function EditVideos({ musician }: { musician: string }) {
  const videos = useVideos(musician);
  const queries = useQueryClient();
  const [round, setRound] = useState(0);
  const changed = () =>
    queries.invalidateQueries({ queryKey: ["videos", musician] });
  const removing = useMutation({
    mutationFn: async (video_id: string) => {
      const path = { profile_id: musician, video_id };
      await api("delete", "/v1/musicians/{profile_id}/videos/{video_id}", {
        path,
      });
      await changed();
    },
  });
  const all = videos.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className="flex max-w-xl flex-col gap-5 border-ink border-t-2 pt-6">
      <h2 className="text-2xl">Videos</h2>
      {all.length > 0 && (
        <ul className="flex flex-col gap-2">
          {all.map((one) => (
            <li
              key={one.id}
              className="flex items-stretch border-2 border-ink bg-card"
            >
              <span className="min-w-0 flex-1 self-center px-3 py-2">
                {one.title}
              </span>
              <button
                type="button"
                aria-label={`Remove ${one.title}`}
                onClick={() => !removing.isPending && removing.mutate(one.id)}
                className="min-h-11 min-w-11 border-ink border-l-2 hover:bg-mustard"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {removing.isError && <Notice>{explain(removing.error)}</Notice>}
      <More
        has={videos.hasNextPage}
        loading={videos.isFetchingNextPage}
        failed={videos.isFetchNextPageError}
        load={videos.fetchNextPage}
      />
      <AddVideo
        key={round}
        musician={musician}
        onAdded={async () => {
          await changed();
          setRound(round + 1);
        }}
      />
    </section>
  );
}

function AddVideo({
  musician,
  onAdded,
}: {
  musician: string;
  onAdded: () => Promise<void>;
}) {
  const adding = useMutation({
    mutationFn: async (body: Draft) => {
      await api("post", "/v1/musicians/{profile_id}/videos", {
        path: { profile_id: musician },
        body,
      });
      await onAdded();
    },
  });
  const { isWrong, props, text, tick } = useForm({
    start: BLANK,
    check,
    save: adding.mutateAsync,
    error: adding.error,
    fromApi: (error) =>
      error.code === "video_exists"
        ? { url: "You have this one already" }
        : sameNames<Draft>(error),
  });
  return (
    <form {...props} className="flex flex-col gap-5">
      <TextField
        label="Link to a YouTube video"
        inputMode="url"
        maxLength={200}
        {...text("url")}
      />
      <TextField
        label="Title of the video"
        maxLength={200}
        autoComplete="off"
        {...text("title")}
      />
      <Checkbox label="Show it in the feed" {...tick("share_to_feed")} />
      {adding.isError && !isWrong && <Notice>{explain(adding.error)}</Notice>}
      <div>
        <Button type="submit" busy={adding.isPending}>
          {adding.isPending ? "Adding …" : "Add the video"}
        </Button>
      </div>
    </form>
  );
}
