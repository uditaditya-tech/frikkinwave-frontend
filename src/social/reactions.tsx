"use client";

import { useState } from "react";
import { explain } from "@/api/explain";
import { Button } from "@/ui/button";
import { Comments } from "./comments";
import { type Engagement, useReaction } from "./engagement";

/** Likes and followers are counted a moment later. Your own is never missing, see isOn. */
function counted(count: number, word: string): string {
  return `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;
}

export function FollowButton({
  kind,
  id,
}: {
  kind: "profile" | "concert";
  id: string;
}) {
  const { data, isOn, error, press } = useReaction("follow", kind, id);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        kind={isOn ? "plain" : "loud"}
        aria-pressed={isOn}
        onClick={press}
      >
        {isOn ? "Following" : "Follow"}
      </Button>
      {data && (
        <span className="text-sm">
          {counted(Math.max(data.follower_count, isOn ? 1 : 0), "follower")}
        </span>
      )}
      {error && (
        <p role="alert" className="text-red-dark text-sm">
          {explain(error)}
        </p>
      )}
    </div>
  );
}

/** Like and comment. On a page of its own the comments are open from the start. */
export function Reactions({
  kind,
  id,
  author,
  seed,
  isPage = false,
}: {
  kind: "post" | "concert" | "news_story";
  id: string;
  /** Who may delete the comments of others. Only for posts. */
  author?: string;
  seed?: Engagement | null;
  isPage?: boolean;
}) {
  const { data, isOn, error, press } = useReaction("like", kind, id, seed);
  const [isOpen, setOpen] = useState(isPage);
  const comments = data?.comment_count ?? 0;
  const quiet =
    "inline-flex min-h-11 items-center gap-1 font-medium underline-offset-4 hover:underline";
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6">
        <button
          type="button"
          aria-pressed={isOn}
          onClick={press}
          className={quiet}
        >
          <span aria-hidden="true" className={isOn ? "text-red" : undefined}>
            {isOn ? "♥" : "♡"}
          </span>
          <span className="sr-only">Like, </span>
          {counted(Math.max(data?.like_count ?? 0, isOn ? 1 : 0), "like")}
        </button>
        {isPage ? (
          <span className={quiet}>
            {comments >= 1000
              ? "1,000+ comments"
              : counted(comments, "comment")}
          </span>
        ) : (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
            className={quiet}
          >
            {comments >= 1000
              ? "1,000+ comments"
              : counted(comments, "comment")}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-red-dark text-sm">
          {explain(error)}
        </p>
      )}
      {isOpen && <Comments kind={kind} id={id} author={author} />}
    </div>
  );
}
