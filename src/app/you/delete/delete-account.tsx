"use client";

import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { SignedIn } from "@/shell/signed-in";
import { Button, ButtonLink } from "@/ui/button";
import { TextField } from "@/ui/field";
import { Notice } from "@/ui/notice";

const WORD = "delete";

export function DeleteAccount() {
  return <SignedIn>{() => <Ask />}</SignedIn>;
}

function Ask() {
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState("");
  const deleting = useMutation({
    mutationFn: () => api("delete", "/v1/me", {}),
    // Loads everything anew, so that nothing of the account stays in this page.
    onSuccess: () => {
      localStorage.clear();
      window.location.replace("/deleted");
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (deleting.isPending || deleting.isSuccess) return;
    if (text.trim().toLowerCase() !== WORD)
      return setWrong(`Type “${WORD}” to go on`);
    deleting.mutate();
  }
  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-6" noValidate>
      <h1 className="text-4xl sm:text-5xl">Delete your account</h1>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        <li>
          All your musicians, jam pads and venues disappear at once, with their
          posts, messages and concerts.
        </li>
        <li>
          You leave your bands. If you are the only admin, whoever is there
          longest takes over.
        </li>
        <li>After 30 days everything about you is erased.</li>
        <li>
          Until then you can’t sign in with this Google account. Afterwards you
          can start again from nothing.
        </li>
      </ul>
      <p className="font-medium">This can’t be undone.</p>
      <TextField
        label={`Type “${WORD}” to confirm`}
        autoComplete="off"
        autoCapitalize="none"
        value={text}
        error={wrong}
        onChange={(event) => {
          setText(event.target.value);
          setWrong("");
        }}
      />
      {deleting.isError && <Notice>{explain(deleting.error)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          kind="loud"
          busy={deleting.isPending || deleting.isSuccess}
        >
          {deleting.isPending ? "Deleting …" : "Delete my account"}
        </Button>
        <ButtonLink href="/you">Keep it</ButtonLink>
      </div>
    </form>
  );
}
