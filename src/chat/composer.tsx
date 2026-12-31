"use client";

import { type FormEvent, useId, useState } from "react";
import { Button } from "@/ui/button";

const MOST = 4000;

/** Enter sends, Shift and Enter starts a line. On a phone, Enter starts a line. */
export function Composer({
  busy = false,
  autoFocus,
  onSend,
}: {
  busy?: boolean;
  autoFocus?: boolean;
  onSend: (body: string) => void;
}) {
  const id = useId();
  const [body, setBody] = useState("");
  function send(event?: FormEvent) {
    event?.preventDefault();
    if (!body.trim() || busy) return;
    onSend(body);
    setBody("");
  }
  return (
    <form onSubmit={send} className="flex items-end gap-3">
      <label htmlFor={id} className="sr-only">
        Your message
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={MOST}
        value={body}
        // biome-ignore lint/a11y/noAutofocus: only where people came to write
        autoFocus={autoFocus}
        placeholder="Write something"
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing
          )
            return;
          if (window.matchMedia("(pointer: coarse)").matches) return;
          event.preventDefault();
          send();
        }}
        className="min-h-11 min-w-0 flex-1 resize-none border-2 border-ink bg-card px-3 py-2 placeholder:text-soft"
      />
      <Button type="submit" kind="loud" busy={busy || !body.trim()}>
        Send
      </Button>
    </form>
  );
}
