"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { IMAGE_TYPES, imageRequest, putFile, Unusable } from "@/api/upload";
import { Fresh } from "@/shell/fresh";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Button, ButtonLink } from "@/ui/button";
import { TextArea } from "@/ui/field";
import { Notice } from "@/ui/notice";

const MOST = 10;
type Chosen = { key: string; file: File; url: string };

/** What else this kind of profile can announce. */
const OTHERS: Record<
  Mine["type"],
  { href: string; label: string } | undefined
> = {
  musician: { href: "/jams/new", label: "Look for people to jam with" },
  band: { href: "/auditions/new", label: "Post an audition" },
  venue: { href: "/concerts/new", label: "Announce a concert" },
  jampad: undefined,
};

export function CreatePost() {
  return <ActingAs>{(acting) => <Create acting={acting} />}</ActingAs>;
}

function Create({ acting }: { acting: Mine }) {
  const other = OTHERS[acting.type];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl">Post something</h1>
        {other && <ButtonLink href={other.href}>{other.label}</ButtonLink>}
      </div>
      <Fresh>{(done) => <Form acting={acting} onSent={done} />}</Fresh>
    </div>
  );
}

function Form({ acting, onSent }: { acting: Mine; onSent: () => void }) {
  const id = useId();
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [wrong, setWrong] = useState("");
  const [sent, setSent] = useState(0);
  const isSending = useRef(false);

  // The browser keeps a picture in memory until it is told not to.
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const all = urls.current;
    return () => {
      for (const url of all) URL.revokeObjectURL(url);
    };
  }, []);

  const sending = useMutation({
    mutationFn: async () => {
      setSent(0);
      const body = {
        caption,
        images: chosen.map(({ file }) => imageRequest(file)),
      };
      const { post, uploads } = await api("post", "/v1/posts", {
        body,
        acting: acting.id,
      });
      const path = { post_id: post.id };
      try {
        await Promise.all(
          uploads.map(async (link, index) => {
            await putFile(link, chosen[index].file);
            setSent((before) => before + 1);
          }),
        );
        await api("post", "/v1/posts/{post_id}/complete", {
          path,
          acting: acting.id,
        });
      } catch (error) {
        // Nobody else can see it, but its author should not find half a post one day.
        await api("delete", "/v1/posts/{post_id}", {
          path,
          acting: acting.id,
        }).catch(() => {});
        throw error;
      }
      return post.id;
    },
    onSuccess: (post) => {
      onSent();
      router.push(`/posts/${post}`);
    },
  });
  const isBusy = sending.isPending || sending.isSuccess;

  function add(files: File[]) {
    setWrong("");
    sending.reset();
    const good: Chosen[] = [];
    for (const file of files) {
      try {
        imageRequest(file);
        const url = URL.createObjectURL(file);
        urls.current.add(url);
        good.push({ key: crypto.randomUUID(), file, url });
      } catch (error) {
        setWrong(`${file.name}: ${(error as Error).message}`);
      }
    }
    if (chosen.length + good.length > MOST)
      setWrong(`${MOST} pictures are the most.`);
    setChosen([...chosen, ...good].slice(0, MOST));
  }

  function earlier(index: number) {
    const next = [...chosen];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    setChosen(next);
  }

  return (
    <form
      className="flex max-w-xl flex-col gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (isSending.current || isBusy) return;
        if (chosen.length === 0)
          return setWrong("Choose at least one picture.");
        isSending.current = true;
        await sending.mutateAsync().catch(() => {});
        isSending.current = false;
      }}
    >
      <p>
        You post as <span className="font-medium">{acting.display_name}</span>.
        The menu at the top changes that.
      </p>
      <div className="flex flex-col items-start gap-3">
        {chosen.length > 0 && (
          <ol
            className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3"
            aria-label="Your pictures"
          >
            {chosen.map((one, index) => (
              <li key={one.key} className="border-2 border-ink bg-card">
                {/* biome-ignore lint/performance/noImgElement: it is only in this browser */}
                <img
                  src={one.url}
                  alt={`Your choice ${index + 1}: ${one.file.name}`}
                  className="aspect-square w-full object-cover"
                />
                <div className="flex justify-between border-ink border-t-2">
                  <button
                    type="button"
                    disabled={index === 0 || isBusy}
                    onClick={() => earlier(index)}
                    aria-label={`Move picture ${index + 1} forward`}
                    className="min-h-11 min-w-11 disabled:opacity-30"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      setChosen(chosen.filter((each) => each !== one))
                    }
                    aria-label={`Remove picture ${index + 1}`}
                    className="min-h-11 min-w-11"
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
        <input
          id={id}
          type="file"
          multiple
          accept={IMAGE_TYPES.join()}
          disabled={isBusy || chosen.length >= MOST}
          aria-describedby={`${id}-wrong`}
          onChange={(event) => {
            add([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
          className="peer sr-only"
        />
        <label
          htmlFor={id}
          className="inline-flex min-h-11 items-center border-2 border-ink bg-card px-5 py-2 font-medium peer-disabled:opacity-60 peer-focus-visible:outline-3 peer-focus-visible:outline-teal peer-focus-visible:outline-offset-2"
        >
          {chosen.length ? "Add more pictures" : "Choose pictures"}
        </label>
        <p
          id={`${id}-wrong`}
          aria-live="polite"
          className="font-medium text-red-dark text-sm"
        >
          {wrong}
        </p>
      </div>
      <TextArea
        label="Words"
        hint="Search finds your post by these. You can leave them out."
        maxLength={2000}
        value={caption}
        onChange={(event) => setCaption(event.target.value)}
      />
      {sending.isError && (
        <Notice>
          {sending.error instanceof Unusable
            ? sending.error.message
            : sending.error.message === "storage"
              ? "The pictures could not be sent. Try again."
              : explain(sending.error)}
        </Notice>
      )}
      <div>
        <Button type="submit" kind="loud" busy={isBusy}>
          {isBusy
            ? `Sending ${Math.min(sent + 1, chosen.length)} of ${chosen.length} …`
            : "Post"}
        </Button>
      </div>
    </form>
  );
}
