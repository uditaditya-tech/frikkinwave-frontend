"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { type FormEvent, useRef, useState } from "react";
import { type Answer, api } from "@/api/client";
import { explain } from "@/api/explain";
import { Report } from "@/moderation/report";
import { NameOf, useName } from "@/profiles/names";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { TextArea } from "@/ui/field";
import { More } from "@/ui/more";
import { Loading, Notice } from "@/ui/notice";
import { ago } from "@/ui/when";
import { type Engagement, useActing } from "./engagement";

type Kind = "post" | "concert" | "news_story";
type Comment = Answer<"/v1/comments", "get">["items"][number];

export function Comments({
  kind,
  id,
  author,
}: {
  kind: Kind;
  id: string;
  author?: string;
}) {
  const { acting } = useActing();
  const queries = useQueryClient();
  const key = ["comments", kind, id];
  const comments = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/comments", {
        query: { target_type: kind, target_id: id, cursor: pageParam },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });

  async function changed(by: 1 | -1) {
    // Not asked for again: likes are counted a moment later, so a fresh like would seem lost.
    queries.setQueryData<Engagement | null>(
      ["engagement", acting ?? null, `${kind}:${id}`],
      (before) =>
        before && {
          ...before,
          comment_count: Math.max(0, before.comment_count + by),
        },
    );
    await queries.invalidateQueries({ queryKey: key });
  }

  const all = comments.data?.pages.flatMap((page) => page.items);
  return (
    <section aria-label="Comments" className="flex flex-col gap-5 py-3">
      <Write kind={kind} id={id} onDone={() => changed(1)} />
      {comments.isError && !all && (
        <Notice>
          <p className="mb-3">The comments can’t be loaded right now.</p>
          <Button onClick={() => comments.refetch()}>Try again</Button>
        </Notice>
      )}
      {comments.isPending && <Loading what="the comments" />}
      {all?.length === 0 && (
        <p className="text-soft">Nobody has said anything yet.</p>
      )}
      {all && all.length > 0 && (
        <ul className="flex flex-col gap-5">
          {all.map((one) => (
            <One
              key={one.id}
              comment={one}
              mayDelete={
                acting !== undefined &&
                [one.author_profile_id, author].includes(acting)
              }
              onDone={() => changed(-1)}
            />
          ))}
        </ul>
      )}
      <More
        has={comments.hasNextPage}
        loading={comments.isFetchingNextPage}
        failed={comments.isFetchNextPageError}
        load={comments.fetchNextPage}
      />
    </section>
  );
}

function Write({
  kind,
  id,
  onDone,
}: {
  kind: Kind;
  id: string;
  onDone: () => Promise<void>;
}) {
  const { acting, ask } = useActing();
  const [body, setBody] = useState("");
  // Stays the same when the same words are sent again, so they never appear twice.
  const key = useRef<string>(undefined);
  const sending = useMutation({
    mutationFn: async () => {
      key.current ??= crypto.randomUUID();
      await api("post", "/v1/comments", {
        body: {
          client_comment_id: key.current,
          target_type: kind,
          target_id: id,
          body,
        },
        acting: acting as string,
      });
      await onDone();
    },
    onSuccess: () => {
      key.current = undefined;
      setBody("");
    },
  });

  if (!acting) {
    return (
      <div>
        <Button onClick={ask}>Say something</Button>
      </div>
    );
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (body.trim() && !sending.isPending) sending.mutate();
  }
  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-3">
      <div className="w-full">
        <TextArea
          label="Your comment"
          rows={2}
          maxLength={2000}
          value={body}
          error={sending.error ? explain(sending.error) : undefined}
          onChange={(event) => {
            key.current = undefined;
            sending.reset();
            setBody(event.target.value);
          }}
        />
      </div>
      <Button type="submit" busy={sending.isPending || !body.trim()}>
        {sending.isPending ? "Sending …" : "Comment"}
      </Button>
    </form>
  );
}

function One({
  comment,
  mayDelete,
  onDone,
}: {
  comment: Comment;
  mayDelete: boolean;
  onDone: () => Promise<void>;
}) {
  const { acting, ask } = useActing();
  const [isReporting, setReporting] = useState(false);
  const author = useName(comment.author_profile_id);
  const deleting = useMutation({
    mutationFn: async () => {
      await api("delete", "/v1/comments/{comment_id}", {
        path: { comment_id: comment.id },
        acting: acting as string,
      });
      await onDone();
    },
  });
  return (
    <li className="flex gap-3">
      <Avatar
        name={author?.display_name ?? "?"}
        url={author?.avatar_url ?? null}
        size="small"
      />
      <div className="min-w-0 flex-1">
        <p>
          <NameOf id={comment.author_profile_id} />{" "}
          <span className="text-soft text-sm">{ago(comment.created_at)}</span>
        </p>
        <p className="whitespace-pre-line">{comment.body}</p>
        {mayDelete && (
          <button
            type="button"
            onClick={() => !deleting.isPending && deleting.mutate()}
            className="min-h-8 text-sm text-soft underline underline-offset-4"
          >
            Delete<span className="sr-only"> this comment</span>
          </button>
        )}
        {acting !== comment.author_profile_id && (
          <button
            type="button"
            aria-expanded={isReporting}
            onClick={() => (acting ? setReporting(!isReporting) : ask())}
            className="ml-4 min-h-8 text-sm text-soft underline underline-offset-4 first-of-type:ml-0"
          >
            Report<span className="sr-only"> this comment</span>
          </button>
        )}
        {isReporting && (
          <Report
            kind="comment"
            id={comment.id}
            onClose={() => setReporting(false)}
          />
        )}
        {deleting.isError && (
          <p role="alert" className="text-red-dark text-sm">
            {explain(deleting.error)}
          </p>
        )}
      </div>
    </li>
  );
}
