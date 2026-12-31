import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import {
  type BrowserContext,
  test as base,
  expect,
  type Page,
} from "@playwright/test";
import { API } from "../src/config";

const BACKEND = process.env.BACKEND_DIR ?? "../frikkinwave-backend";

export type Account = {
  user_id: string;
  access_token: string;
  csrf_token: string;
};

/** A new account, made by Auth's own command for tests. Nobody can sign in as it. */
export function makeAccount(chosen?: number): Account {
  // Far from the numbers that load tests and the demo use.
  const number = chosen ?? randomInt(3_000_000_000_000, 4_000_000_000_000);
  const command =
    "compose exec -T auth service fake-users --count 1 --output /dev/stdout --first";
  const line = execFileSync("docker", [...command.split(" "), String(number)], {
    cwd: BACKEND,
    encoding: "utf8",
  });
  return JSON.parse(line);
}

/** What the browser has after signing in, except the refresh token: these accounts have none. */
export async function signIn(
  context: BrowserContext,
  account: Account,
): Promise<void> {
  const shared = {
    domain: "localhost",
    path: "/",
    secure: true,
    sameSite: "Lax" as const,
  };
  await context.addCookies([
    {
      ...shared,
      name: "access_token",
      value: account.access_token,
      httpOnly: true,
    },
    { ...shared, name: "csrf_token", value: account.csrf_token },
  ]);
}

export async function ask<T>(
  account: Account,
  method: string,
  path: string,
  body?: unknown,
  acting?: string,
): Promise<T> {
  const response = await fetch(API + path, {
    method,
    headers: {
      Cookie: `access_token=${account.access_token}; csrf_token=${account.csrf_token}`,
      "X-CSRF-Token": account.csrf_token,
      "Content-Type": "application/json",
      ...(acting ? { "X-Acting-Profile-Id": acting } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok)
    throw new Error(`${method} ${path}: ${await response.text()}`);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export type Made = {
  id: string;
  handle: string;
  display_name: string;
  version: number;
};

/** Profiles made without the site, for tests about something else. */
export function makeProfile(
  account: Account,
  type: string,
  name: string,
  more = {},
) {
  return ask<Made>(account, "POST", "/v1/profiles", {
    type,
    handle: newHandle(),
    display_name: name,
    city: "Delhi",
    country: "IN",
    share_to_feed: false,
    ...more,
  });
}

export function newHandle(): string {
  return `t_${randomInt(2 ** 47).toString(36)}`;
}

export const test = base.extend<{ account: Account; signedIn: Page }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright needs the braces
  account: async ({}, use) => use(makeAccount()),
  signedIn: async ({ page, context, account }, use) => {
    await signIn(context, account);
    await page.addInitScript(() => {
      if (!localStorage.getItem("session_renewed_at")) {
        localStorage.setItem("session_renewed_at", String(Date.now()));
      }
    });
    await use(page);
  },
});
export { expect };

/** What is on the page that is open now. Next.js keeps the ones before it, hidden. */
export function visible(page: Page, text: string | RegExp) {
  return page.getByText(text).filter({ visible: true });
}

/** Everybody else who is signed in, each in a browser of their own. */
export async function another(
  page: Page,
  account = makeAccount(),
): Promise<{ page: Page; account: Account }> {
  const browser = page.context().browser();
  if (!browser) throw new Error("no browser");
  const context = await browser.newContext();
  await signIn(context, account);
  await context.addInitScript(() =>
    localStorage.setItem("session_renewed_at", String(Date.now())),
  );
  return { page: await context.newPage(), account };
}

export const VENUE = {
  venue: { address: "12 Test Road", lat: 28.6, lng: 77.2 },
};
export const JAMPAD = {
  jampad: {
    area: "Hauz Khas",
    address: "4 Secret Lane",
    lat: 28.55,
    lng: 77.2,
  },
};

/** Whom the local settings let decide about reports. Everybody shares this one account. */
export const MODERATOR = 1_000_000_000_000;

/** Services hear of a new profile from each other a moment later. */
export async function eventually<T>(work: () => Promise<T>): Promise<T> {
  for (let left = 40; ; left--) {
    try {
      return await work();
    } catch (error) {
      if (left === 0) throw error;
      await new Promise((done) => setTimeout(done, 250));
    }
  }
}

/** Social hears of a concert a moment later too. Until then nobody can like it. */
export async function waitForSocial(
  account: Account,
  acting: Made,
  concert: string,
): Promise<void> {
  await eventually(() =>
    ask(account, "PUT", `/v1/follows/concert/${concert}`, undefined, acting.id),
  );
}
