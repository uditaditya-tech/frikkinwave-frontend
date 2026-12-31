"use client";

import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { type Answer, api } from "@/api/client";
import { explain } from "@/api/explain";
import { Button } from "@/ui/button";
import { Select, TextArea } from "@/ui/field";
import { Notice } from "@/ui/notice";

export type Case = Answer<"/v1/moderation/cases", "get">["items"][number];
export type Reason = keyof typeof REASONS;

export const REASONS = {
  spam: "Spam or a scam",
  harassment: "It harasses somebody",
  hate: "Hate",
  sexual: "Sexual content",
  violence: "Violence",
  impersonation: "They pretend to be somebody else",
  illegal: "It is illegal",
  other: "Something else",
};

export function Report({
  kind,
  id,
  onClose,
}: {
  kind: Case["target_type"];
  id: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<Reason | "">("");
  const [note, setNote] = useState("");
  const [wrong, setWrong] = useState("");
  const sending = useMutation({
    mutationFn: (chosen: Reason) =>
      api("post", "/v1/reports", {
        body: { target_type: kind, target_id: id, reason: chosen, note },
      }),
  });
  if (sending.isSuccess) {
    return (
      <Notice kind="good">
        Thank you. A moderator will look at it. Nobody learns who reported it.
      </Notice>
    );
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason) return setWrong("Choose what is wrong");
    if (!sending.isPending) sending.mutate(reason);
  }
  return (
    <form
      onSubmit={submit}
      aria-label={`Report this ${kind}`}
      className="flex max-w-xl flex-col gap-4 border-2 border-ink bg-card p-4"
    >
      <Select
        label={`What is wrong with this ${kind}?`}
        value={reason}
        error={wrong}
        autoFocus
        onChange={(event) => {
          setReason(event.target.value as Reason | "");
          setWrong("");
        }}
      >
        <option value="">Choose one</option>
        {Object.entries(REASONS).map(([value, words]) => (
          <option key={value} value={value}>
            {words}
          </option>
        ))}
      </Select>
      <TextArea
        label="Anything a moderator should know (optional)"
        rows={2}
        maxLength={1000}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      {sending.isError && <Notice>{explain(sending.error)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" kind="loud" busy={sending.isPending}>
          {sending.isPending ? "Sending …" : "Send the report"}
        </Button>
        <Button kind="quiet" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
