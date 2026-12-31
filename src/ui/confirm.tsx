"use client";

import { useState } from "react";
import { Button } from "./button";

/** For what cannot be undone: asks once more, in the same place. */
export function Confirm({
  label,
  question,
  yes,
  no = "No, go back",
  busy,
  onYes,
}: {
  label: string;
  question: string;
  yes: string;
  no?: string;
  busy: boolean;
  onYes: () => void;
}) {
  const [isAsking, setAsking] = useState(false);
  if (!isAsking) {
    return (
      <Button kind="quiet" onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <fieldset className="border-2 border-ink bg-card p-4">
      <legend className="sr-only">{question}</legend>
      <p aria-hidden="true" className="mb-3 font-medium">
        {question}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button kind="loud" onClick={onYes} busy={busy}>
          {yes}
        </Button>
        {/* The button that was pressed is gone, and this one is safe. */}
        <Button autoFocus onClick={() => setAsking(false)}>
          {no}
        </Button>
      </div>
    </fieldset>
  );
}
