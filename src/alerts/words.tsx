import type { ReactNode } from "react";
import { concertTime } from "@/ui/when";
import type { Alert } from "./queries";

/** The payload is only for display, and a newer API may leave things out. */
function text(alert: Alert, name: string): string {
  const value = (alert.payload as Record<string, unknown>)[name];
  return typeof value === "string" ? value : "";
}

function when(alert: Alert, name = "starts_at"): string {
  try {
    return concertTime(text(alert, name), text(alert, "time_zone"));
  } catch {
    return "";
  }
}

/** What happened, in one sentence. null: this site does not know this kind yet. */
export function sentence(alert: Alert): ReactNode | null {
  const who = (
    <b className="font-medium">{alert.actor?.display_name ?? "Somebody"}</b>
  );
  const title = (
    <b className="font-medium">{text(alert, "title") || "a concert"}</b>
  );
  switch (alert.type) {
    case "band_invite":
      return <>{who} invites you to join the band</>;
    case "join_request":
      return <>{who} asks to join your band</>;
    case "past_member_request":
      return <>{who} would like to list you as a former member</>;
    case "request_accepted":
      return text(alert, "kind") === "join_request" ? (
        <>{who} said yes. You are in the band!</>
      ) : (
        <>{who} said yes to your band</>
      );
    case "removed_from_band":
      return <>You are no longer a member of {who}</>;
    case "admin_changed":
      return (alert.payload as { is_admin?: unknown }).is_admin ? (
        <>You are now an admin of {who}</>
      ) : (
        <>You are no longer an admin of {who}</>
      );
    case "concert_added":
      return (
        <>
          {who} put your band on the line-up of {title}, {when(alert)}
        </>
      );
    case "concert_removed":
      return (
        <>
          {who} took your band off {title}
        </>
      );
    case "band_withdrew":
      return (
        <>
          {who} can’t play at {title}
        </>
      );
    case "concert_changed": {
      const before = text(alert, "previous_title");
      return (
        <>
          {title} {before && `(before: ${before}) `}
          {text(alert, "previous_starts_at") ? "has a new time: " : "is on "}
          {when(alert)}
        </>
      );
    }
    case "concert_cancelled":
      return <>{title} is cancelled</>;
    case "concert_reminder":
      return (
        <>
          {title} is coming up: {when(alert)}
        </>
      );
    case "application_received":
      return <>{who} answered what you posted</>;
    case "application_rejected":
      return <>{who} chose somebody else this time</>;
    case "jam_invite":
      return <>{who} wants to jam with you</>;
    case "jam_accepted":
      return <>{who} said yes to a jam</>;
    case "comment":
      return <>{who} commented on your post</>;
    case "message":
      return <>{who} wrote to you</>;
    case "message_request":
      return <>{who} would like to write to you</>;
    case "message_request_accepted":
      return <>{who} answers your message request</>;
    default:
      return null;
  }
}

/** Where it leads. Some lead to the page of whoever did it, which needs their handle. */
export function target(alert: Alert, handle?: string): string | undefined {
  const id = alert.subject_id;
  switch (alert.subject_type) {
    case "membership_request":
      if (alert.type !== "request_accepted") return "/requests";
      return handle && `/@${handle}`;
    case "band":
      return handle && `/@${handle}`;
    case "concert":
      return `/concerts/${id}`;
    case "application":
      return `/applications/${id}`;
    case "jam_invite":
      return "/requests";
    case "post":
      return `/posts/${id}`;
    case "conversation":
      return `/messages/${id}`;
    default:
      return undefined;
  }
}
