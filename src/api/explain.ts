import { Refused } from "./client";

const WORDS: Record<string, string> = {
  not_allowed: "That is not possible here.",
  forbidden: "You can’t do this as the profile you act as now.",
  not_found: "That is not there any more.",
  rate_limited:
    "That was a lot in a short time. Wait a moment, then try again.",
};

/** What went wrong, in words for people. `own` has the codes that only one place knows. */
export function explain(
  error: Error,
  own: Record<string, string> = {},
): string {
  if (!(error instanceof Refused))
    return "Something went wrong here. Try again.";
  const words = own[error.code] ?? WORDS[error.code];
  if (words) return words;
  if (error.code === "offline" || error.status >= 500) {
    return "Frikkinwave can’t be reached right now. Nothing is lost: try again in a moment.";
  }
  return error.message || "That was not accepted.";
}
