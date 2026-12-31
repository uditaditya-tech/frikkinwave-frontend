"use client";

import Link from "next/link";
import type { Answer } from "@/api/client";
import { ProfileLink, type Summary, useName } from "@/profiles/names";
import { Avatar } from "@/ui/avatar";
import { ago } from "@/ui/when";
import type { Engagement } from "./engagement";
import { Reactions } from "./reactions";

export type Post = Answer<"/v1/posts/{post_id}", "get">;
type Picture = Post["images"][number];

function OnePicture({
  picture,
  alt,
  eager,
}: {
  picture: Picture;
  alt: string;
  eager: boolean;
}) {
  const largest = picture.sizes.at(-1);
  if (!largest) return null;
  return (
    // biome-ignore lint/performance/noImgElement: the sizes are made already, see ui/avatar.tsx
    <img
      src={largest.url}
      srcSet={picture.sizes.map((one) => `${one.url} ${one.width}w`).join(", ")}
      sizes="(min-width: 42rem) 42rem, 100vw"
      width={picture.width ?? undefined}
      height={picture.height ?? undefined}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      className="max-h-[80dvh] w-full bg-ink object-contain"
    />
  );
}

/** One picture as it is, several side by side to swipe through. */
export function Pictures({
  post,
  by,
  eager = false,
}: {
  post: Pick<Post, "images">;
  by: string;
  eager?: boolean;
}) {
  const shown = post.images.filter((one) => one.sizes.length > 0);
  if (shown.length === 0) return null;
  if (shown.length === 1) {
    return (
      <OnePicture picture={shown[0]} alt={`Picture by ${by}`} eager={eager} />
    );
  }
  return (
    <section
      aria-label={`${shown.length} pictures by ${by}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: so that the arrow keys can scroll it
      tabIndex={0}
      className="overflow-x-auto snap-x snap-mandatory"
    >
      <ul className="flex">
        {shown.map((one, index) => (
          <li
            key={one.id}
            className="flex w-full shrink-0 snap-center items-center bg-ink"
          >
            <OnePicture
              picture={one}
              alt={`Picture ${index + 1} of ${shown.length} by ${by}`}
              eager={eager && index === 0}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A post in a list. The caption shows a few lines, and its own page shows the rest. */
export function PostCard({
  post,
  author,
  seed,
}: {
  post: Post;
  author?: Summary;
  seed?: Engagement | null;
}) {
  const looked = useName(author ? undefined : post.author_profile_id);
  const by = author ?? looked;
  const at = post.published_at ?? post.created_at;
  return (
    <article className="border-2 border-ink bg-card">
      <header className="flex items-center gap-3 p-4">
        <Avatar
          name={by?.display_name ?? "?"}
          url={by?.avatar_url ?? null}
          size="small"
        />
        <p className="min-w-0">
          {by && <ProfileLink profile={by} />}
          <Link
            href={`/posts/${post.id}`}
            className="block text-soft text-sm hover:underline"
          >
            <span className="sr-only">Open this post, </span>
            {ago(at)}
          </Link>
        </p>
      </header>
      <Pictures post={post} by={by?.display_name ?? "somebody"} />
      <div className="px-4 py-2">
        {post.caption && (
          <p className="line-clamp-4 whitespace-pre-line pt-2">
            {post.caption}
          </p>
        )}
        <Reactions
          kind="post"
          id={post.id}
          author={post.author_profile_id}
          seed={seed}
        />
      </div>
    </article>
  );
}
