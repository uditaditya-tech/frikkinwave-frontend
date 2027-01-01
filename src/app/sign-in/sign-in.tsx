"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { API } from "@/config";
import { useMe } from "@/shell/me";
import { Notice } from "@/ui/notice";

// The codes are in the backend's contracts/openapi/auth.yaml.
const FAILED: Record<string, string> = {
  cancelled:
    "You closed Google’s page, so nothing happened. Try again whenever you like.",
  flow_expired:
    "That took too long, or you came back from another browser. Please start again.",
  google_failed: "Google did not answer as expected. Please try again.",
  email_unverified:
    "Google says your email address is not confirmed yet. Confirm it there first.",
  account_banned: "This account was closed because it broke the rules.",
  account_deleting:
    "This account is being deleted. You can start again after 30 days.",
  try_again: "Something is down on our side. Please try again in a moment.",
};

/** Only a page of this site: a link must not send people elsewhere after they sign in. */
export function safeReturn(wanted: string | null): string {
  if (!wanted?.startsWith("/") || /^\/[/\\]/.test(wanted)) return "/";
  return wanted;
}

export function SignIn() {
  const search = useSearchParams();
  const router = useRouter();
  const me = useMe();
  const error = search.get("error");
  const back = safeReturn(search.get("return_to"));
  useEffect(() => {
    if (me.state === "signed-in") router.replace(back);
  }, [me.state, router, back]);

  return (
    <>
      {error && <Notice>{FAILED[error] ?? FAILED.google_failed}</Notice>}
      <p>
        One account for everything: your own profile, your bands, your rehearsal
        room, your venue.
      </p>
      {/* A page of the API, which sends the browser on to Google. */}
      <a
        href={`${API}/v1/auth/google/start?return_to=${encodeURIComponent(back)}`}
        className="inline-flex min-h-12 items-center justify-center border-2 border-ink bg-red px-5 py-2 font-medium text-card transition-[box-shadow,translate] duration-100 hover:-translate-0.5 hover:shadow-print"
      >
        Continue with Google
      </a>
      <p className="text-soft text-sm">
        We learn your email address from Google and show it to nobody. We never
        see your password.{" "}
        <Link
          href="/privacy"
          className="underline underline-offset-4 hover:decoration-2"
        >
          What we store
        </Link>
      </p>
    </>
  );
}
