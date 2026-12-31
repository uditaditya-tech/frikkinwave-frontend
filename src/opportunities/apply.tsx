"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { api, Refused } from "@/api/client";
import { explain } from "@/api/explain";
import { Unusable } from "@/api/upload";
import { Fresh } from "@/shell/fresh";
import { useMe } from "@/shell/me";
import { useActing } from "@/social/engagement";
import { Button, ButtonLink } from "@/ui/button";
import { TextArea, TextField } from "@/ui/field";
import { Notice } from "@/ui/notice";
import type { Opportunity } from "./draft";
import { sendPdf } from "./pdf";

const MOST = 10;
type Attached = {
  key: string;
  name: string;
  input?:
    | { kind: "pdf"; upload_id: string }
    | { kind: "link" | "youtube"; url: string };
  error?: string;
};

const WORDS = {
  already_applied: "You have answered this before. You can’t do it twice.",
  closed: "This is closed meanwhile.",
  file_not_ready: "One of the files is gone. Remove it and add it again.",
};

/** Musicians answer an audition or a jam here. */
export function Apply({ opportunity }: { opportunity: Opportunity }) {
  const me = useMe();
  const { ask } = useActing();
  const isJam = opportunity.type === "jam";
  if (me.state === "unknown" || me.state === "failed") return null;
  if (me.state === "visitor" || !me.acting) {
    return (
      <div>
        <Button kind="loud" onClick={ask}>
          {isJam ? "Join in" : "Apply"}
        </Button>
      </div>
    );
  }
  if (me.acting.type !== "musician") {
    return (
      <p className="text-soft">
        Only musicians can answer. The menu at the top changes who you act as.
      </p>
    );
  }
  const acting = me.acting.id;
  return (
    <Fresh key={acting}>
      {(done) => (
        <Form opportunity={opportunity} acting={acting} onSent={done} />
      )}
    </Fresh>
  );
}

function isYouTube(url: URL): boolean {
  return /^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)$/.test(url.hostname);
}

/** A link as somebody pastes it. Without https: it is added, and other kinds are refused. */
function linked(text: string): Attached | string {
  let url: URL;
  try {
    url = new URL(/^[a-z]+:/i.test(text) ? text : `https://${text}`);
  } catch {
    return "That is not a link";
  }
  if (url.protocol !== "https:") return "Only links that begin with https://";
  if (!url.hostname.includes(".")) return "That is not a link";
  const kind = isYouTube(url) ? "youtube" : "link";
  return {
    key: crypto.randomUUID(),
    name: url.href,
    input: { kind, url: url.href },
  };
}

function Form({
  opportunity,
  acting,
  onSent,
}: {
  opportunity: Opportunity;
  acting: string;
  onSent: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const queries = useQueryClient();
  const isJam = opportunity.type === "jam";
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [wrong, setWrong] = useState("");
  const [attached, setAttached] = useState<Attached[]>([]);
  const isFull = attached.length >= MOST;
  const isLoading = attached.some((one) => !one.input && !one.error);

  const sending = useMutation({
    mutationFn: () =>
      api("post", "/v1/opportunities/{opportunity_id}/applications", {
        path: { opportunity_id: opportunity.id },
        body: {
          message,
          attachments: attached.flatMap((one) => one.input ?? []),
        },
        acting,
      }),
    onSuccess: (application) => {
      onSent();
      queries.invalidateQueries({ queryKey: ["applications", acting] });
      router.push(`/applications/${application.id}`);
    },
  });

  function addLink() {
    if (!link.trim()) return;
    const found = linked(link.trim());
    if (typeof found === "string") return setWrong(found);
    setAttached((all) => [...all, found]);
    setLink("");
    setWrong("");
  }

  async function addFile(file: File) {
    const key = crypto.randomUUID();
    const change = (one: Partial<Attached>) =>
      setAttached((all) =>
        all.map((each) => (each.key === key ? { ...each, ...one } : each)),
      );
    setAttached((all) => [...all, { key, name: file.name }]);
    try {
      const upload_id = await sendPdf(file, acting);
      change({ input: { kind: "pdf", upload_id } });
    } catch (error) {
      change({
        error:
          error instanceof Unusable
            ? error.message
            : error instanceof Refused
              ? explain(error)
              : "It could not be sent. Remove it and try again.",
      });
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.isPending || sending.isSuccess || isLoading) return;
    if (link.trim()) return addLink(); // typed, but not added yet
    sending.mutate();
  }

  return (
    <form
      onSubmit={submit}
      aria-label={isJam ? "Join in" : "Apply"}
      className="flex flex-col gap-6 border-2 border-ink bg-card p-5"
    >
      <h2 className="text-2xl">{isJam ? "Join in" : "Apply"}</h2>
      <TextArea
        label="Your message"
        hint="Only they read it."
        maxLength={2000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />
      {attached.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Attached">
          {attached.map((one) => (
            <li
              key={one.key}
              className="flex items-stretch border-2 border-ink bg-paper"
            >
              <span className="min-w-0 flex-1 self-center px-3 py-2">
                {one.name}
                <span
                  role="status"
                  className={`block text-sm ${one.error ? "font-medium text-red-dark" : "text-soft"}`}
                >
                  {one.error ?? (one.input ? "" : "Sending and checking …")}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${one.name}`}
                onClick={() =>
                  setAttached((all) => all.filter((each) => each !== one))
                }
                className="min-h-11 min-w-11 border-ink border-l-2 hover:bg-mustard"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {isFull ? (
        <p className="text-soft">{MOST} files and links are the most.</p>
      ) : (
        <>
          <div>
            <input
              id={id}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) addFile(file);
              }}
              className="peer sr-only"
            />
            <label
              htmlFor={id}
              className="inline-flex min-h-11 items-center border-2 border-ink bg-card px-5 py-2 font-medium peer-focus-visible:outline-3 peer-focus-visible:outline-teal peer-focus-visible:outline-offset-2"
            >
              Add a PDF
            </label>
            <p className="mt-1.5 text-soft text-sm">
              Up to 20 MB. Nobody else can open it.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <TextField
                label="Add a link"
                hint="To a recording, a video or your site"
                inputMode="url"
                maxLength={2000}
                autoComplete="off"
                value={link}
                error={wrong}
                onChange={(event) => {
                  setLink(event.target.value);
                  setWrong("");
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault(); // adds it, and does not send the whole form
                  addLink();
                }}
              />
            </div>
            <Button className="mt-[1.875rem]" onClick={addLink}>
              Add
            </Button>
          </div>
        </>
      )}
      {sending.isError && (
        <Notice>
          <p>{explain(sending.error, WORDS)}</p>
          {sending.error instanceof Refused &&
            sending.error.code === "already_applied" && (
              <ButtonLink href="/requests" kind="quiet">
                See your applications
              </ButtonLink>
            )}
        </Notice>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          kind="loud"
          busy={sending.isPending || sending.isSuccess || isLoading}
        >
          {sending.isPending ? "Sending …" : "Send"}
        </Button>
        {!isJam && (
          <p className="text-soft text-sm">
            If they choose you, they invite you. You can still say no.
          </p>
        )}
      </div>
    </form>
  );
}
