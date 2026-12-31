"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { Report } from "@/moderation/report";
import { Person, useName } from "@/profiles/names";
import { Button } from "@/ui/button";
import { Confirm } from "@/ui/confirm";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { useTitle } from "@/ui/title";
import { ago } from "@/ui/when";
import { useActing } from "./engagement";
import { Pictures, type Post } from "./post";
import { Reactions } from "./reactions";

export function PostPage() {
  const { id } = useParams<{ id: string }>();
  const post = useQuery({
    queryKey: ["post", id],
    queryFn: ({ signal }) =>
      api("get", "/v1/posts/{post_id}", { path: { post_id: id }, signal }),
    // The pictures are being checked. That takes a few seconds.
    refetchInterval: ({ state }) =>
      state.data?.status === "processing" ? 1500 : false,
  });
  return (
    <Load query={post} what="the post">
      {(data) => <Shown key={id} post={data} />}
    </Load>
  );
}

function Shown({ post }: { post: Post }) {
  const author = useName(post.author_profile_id);
  const { acting, ask } = useActing();
  const [isReporting, setReporting] = useState(false);
  const router = useRouter();
  const queries = useQueryClient();
  const isMine = acting === post.author_profile_id;
  const isOut = post.status === "published";
  useTitle(author ? `Post by ${author.display_name}` : undefined);

  // It has just come out: lists that were loaded before do not have it.
  useEffect(() => {
    if (isOut && isMine)
      queries.invalidateQueries({
        queryKey: ["posts", post.author_profile_id],
      });
  }, [isOut, isMine, post.author_profile_id, queries]);

  const deleting = useMutation({
    mutationFn: () =>
      api("delete", "/v1/posts/{post_id}", {
        path: { post_id: post.id },
        acting: post.author_profile_id,
      }),
    onSuccess: () => {
      queries.removeQueries({ queryKey: ["feed"] });
      queries.removeQueries({ queryKey: ["posts", post.author_profile_id] });
      router.replace(author ? `/@${author.handle}` : "/");
    },
  });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="sr-only">Post{author && ` by ${author.display_name}`}</h1>
      <State post={post} />
      <article className="border-2 border-ink bg-card">
        <div className="p-4">
          {author && (
            <Person profile={author}>
              {ago(post.published_at ?? post.created_at)}
            </Person>
          )}
        </div>
        <Pictures post={post} by={author?.display_name ?? "somebody"} eager />
        {post.caption && (
          <p className="whitespace-pre-line px-4 pt-4">{post.caption}</p>
        )}
        {isOut && (
          <div className="p-4">
            <Reactions
              kind="post"
              id={post.id}
              author={post.author_profile_id}
              isPage
            />
          </div>
        )}
      </article>
      {!isMine && isOut && (
        <div>
          {isReporting ? (
            <Report
              kind="post"
              id={post.id}
              onClose={() => setReporting(false)}
            />
          ) : (
            <Button
              kind="quiet"
              onClick={() => (acting ? setReporting(true) : ask())}
            >
              Report this post
            </Button>
          )}
        </div>
      )}
      {isMine && (
        <div>
          <Confirm
            label="Delete this post"
            question="Delete this post for good?"
            yes="Yes, delete it"
            busy={deleting.isPending || deleting.isSuccess}
            onYes={() => deleting.mutate()}
          />
          {deleting.isError && <Notice>{explain(deleting.error)}</Notice>}
        </div>
      )}
      {isOut && acting && <Similar post={post.id} acting={acting} />}
    </div>
  );
}

/** Only its author ever sees a post that is not out yet. */
function State({ post }: { post: Post }) {
  if (post.status === "processing") {
    return (
      <Notice kind="good">
        Your pictures are being checked. This takes a few seconds.
      </Notice>
    );
  }
  if (post.status === "uploading") {
    return (
      <Notice>
        The pictures of this post never arrived. Delete it and post again.
      </Notice>
    );
  }
  if (post.status === "rejected") {
    const reasons = post.images.map((one) => one.reject_reason);
    return (
      <Notice>
        {reasons.includes("moderation")
          ? "One of the pictures can’t be shown here, so nobody else sees this post. "
          : "One of the files could not be read as a picture, so nobody else sees this post. "}
        Delete it and post again.
      </Notice>
    );
  }
  return null;
}

function Similar({ post, acting }: { post: string; acting: string }) {
  const { data } = useQuery({
    queryKey: ["similar", acting, post],
    queryFn: ({ signal }) =>
      api("get", "/v1/search/similar-posts", {
        query: { post_id: post, limit: 6 },
        acting,
        signal,
      }),
    staleTime: 5 * 60_000,
  });
  // Nice to have. Without an answer there is simply nothing here.
  if (!data?.items.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-2xl">More like this</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {data.items.map((one) => (
          <li key={one.id} className="min-w-0">
            <Link
              href={`/posts/${one.id}`}
              className="group block border-2 border-ink bg-card"
            >
              {one.image_url && (
                // biome-ignore lint/performance/noImgElement: small already, see ui/avatar.tsx
                <img
                  src={one.image_url}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full border-ink border-b-2 object-cover"
                />
              )}
              <span className="block p-3">
                <span className="block font-medium group-hover:underline">
                  {one.author?.display_name}
                </span>
                <span className="line-clamp-2 text-sm">{one.snippet}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
