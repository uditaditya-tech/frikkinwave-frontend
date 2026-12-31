"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useLive } from "@/alerts/live";
import { useAlerts } from "@/alerts/queries";
import { signOut } from "@/api/client";
import { sessionChanged } from "@/api/session";
import { Avatar } from "@/ui/avatar";
import { ButtonLink } from "@/ui/button";
import { KINDS } from "./kinds";
import { actAs, type Mine, useMe } from "./me";

export function Header() {
  const me = useMe();
  return (
    <header className="border-ink border-b-2 bg-paper">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="shrink-0 font-loud text-2xl sm:text-3xl">
          Frikkinwave
        </Link>
        {me.state === "signed-in" && me.acting && <Navigation />}
        {me.state === "visitor" && (
          <ButtonLink href="/sign-in">Sign in</ButtonLink>
        )}
        {me.state === "signed-in" && (
          <Switcher profiles={me.profiles} acting={me.acting} />
        )}
      </div>
    </header>
  );
}

const PLACES = [
  { href: "/", label: "Feed" },
  { href: "/search", label: "Search" },
  { href: "/create", label: "Post" },
  { href: "/messages", label: "Messages" },
  { href: "/alerts", label: "Alerts" },
];

/** In the header, and on a phone at the bottom, where the thumb is. */
function Navigation() {
  const here = usePathname();
  useLive();
  const { pages, all } = useAlerts();
  const unread = pages?.[0].unread_count ?? 0;
  const hasMail = all?.some(
    (one) => !one.read && one.subject_type === "conversation",
  );
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-ink border-t-2 bg-paper pb-[env(safe-area-inset-bottom)] md:static md:mr-auto md:border-0 md:pb-0"
    >
      <ul className="flex">
        {PLACES.map(({ href, label }) => (
          <li key={href} className="flex-1 md:flex-none">
            <Link
              href={href}
              aria-current={
                here === href || (href !== "/" && here.startsWith(`${href}/`))
                  ? "page"
                  : undefined
              }
              className="relative flex min-h-14 items-center justify-center gap-1.5 whitespace-nowrap px-1 font-medium text-sm underline-offset-4 hover:underline aria-[current]:bg-mustard md:min-h-11 md:px-3 md:text-base"
            >
              {label}
              {href === "/messages" && hasMail && (
                <span className="absolute top-2 right-1 size-2.5 rounded-full bg-red md:static">
                  <span className="sr-only">new</span>
                </span>
              )}
              {href === "/alerts" && unread > 0 && (
                <span className="absolute top-0.5 right-0 min-w-5 rounded-full bg-red px-1 text-center text-card text-xs leading-5 md:static">
                  {unread > 99 ? "99+" : unread}
                  <span className="sr-only"> new</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Which of your profiles you act as. The browser closes it on Escape or a click elsewhere. */
function Switcher({
  profiles,
  acting,
}: {
  profiles: Mine[];
  acting: Mine | undefined;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => menu.current?.hidePopover();
  const leaving = useMutation({
    mutationFn: () => signOut(false),
    onSuccess: () => {
      close();
      sessionChanged();
    },
  });
  const entry =
    "flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:bg-mustard";

  return (
    <>
      <button
        type="button"
        popoverTarget="switcher"
        className="flex min-h-11 min-w-0 items-center gap-2 border-2 border-ink bg-card py-1 pr-3 pl-1"
      >
        {acting ? (
          <>
            <Avatar
              name={acting.display_name}
              url={acting.avatar_url}
              size="small"
            />
            <span className="sr-only">You act as</span>
            <span className="truncate font-medium">{acting.display_name}</span>
          </>
        ) : (
          <span className="pl-2 font-medium">Menu</span>
        )}
        <span aria-hidden="true">▾</span>
      </button>
      <div
        ref={menu}
        id="switcher"
        popover="auto"
        className="inset-auto top-14 right-[max(1rem,calc(50vw-31rem))] max-h-[80dvh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto border-2 border-ink bg-card text-ink shadow-print"
      >
        {profiles.length > 0 && (
          <>
            <p id="act-as" className="px-4 pt-3 pb-1 text-sm text-soft">
              Act as
            </p>
            <ul aria-labelledby="act-as">
              {profiles.map((one) => (
                <li key={one.id}>
                  <button
                    type="button"
                    aria-current={one.id === acting?.id || undefined}
                    onClick={() => {
                      actAs(one.id);
                      close();
                    }}
                    className={`${entry} aria-[current]:bg-paper`}
                  >
                    <Avatar
                      name={one.display_name}
                      url={one.avatar_url}
                      size="small"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {one.display_name}
                      </span>
                      <span className="block text-sm text-soft">
                        {KINDS[one.type].name}
                      </span>
                    </span>
                    {one.id === acting?.id && <span aria-hidden="true">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="border-ink border-t-2">
          {acting && (
            <Link href={`/@${acting.handle}`} onClick={close} className={entry}>
              Your page as {acting.display_name}
            </Link>
          )}
          <Link href="/requests" onClick={close} className={entry}>
            Requests and applications
          </Link>
          <Link href="/you" onClick={close} className={entry}>
            Your profiles
          </Link>
          <Link href="/new" onClick={close} className={entry}>
            Create a profile
          </Link>
          <button
            type="button"
            onClick={() => leaving.mutate()}
            className={entry}
          >
            Sign out
          </button>
          {leaving.isError && (
            <p role="alert" className="px-4 pb-3 text-red-dark text-sm">
              That did not work. Try again.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
