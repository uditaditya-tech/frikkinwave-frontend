import { API } from "@/config";
import { answered, look } from "./reach";
import type { paths as Auth } from "./schema/auth";
import type { paths as Chat } from "./schema/chat";
import type { paths as Concert } from "./schema/concert";
import type { paths as Feed } from "./schema/feed";
import type { paths as Moderation } from "./schema/moderation";
import type { paths as Notification } from "./schema/notification";
import type { paths as Opportunity } from "./schema/opportunity";
import type { paths as Profile } from "./schema/profile";
import type { paths as Search } from "./schema/search";
import type { paths as Social } from "./schema/social";
import { hasSession, keepSession, refreshSession } from "./session";

type Paths = Auth &
  Profile &
  Social &
  Moderation &
  Feed &
  Concert &
  Opportunity &
  Search &
  Notification &
  Chat;
type Method = "get" | "post" | "put" | "patch" | "delete";
type Has<M extends Method> = {
  [P in keyof Paths]: Paths[P] extends Record<M, { responses: unknown }>
    ? P
    : never;
}[keyof Paths];
type Operation<P extends keyof Paths, M extends Method> =
  Paths[P] extends Record<M, infer O> ? O : never;
type Content<T> = T extends { content: { "application/json": infer Body } }
  ? Body
  : undefined;
type Good<R> = { [S in keyof R & (200 | 201 | 202 | 204)]: Content<R[S]> };
export type Answer<P extends keyof Paths, M extends Method> =
  Operation<P, M> extends { responses: infer R }
    ? Good<R>[keyof Good<R>]
    : never;

type Parameters<O> = O extends { parameters: infer P } ? P : unknown;
type Sent<O> = O extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? { body: B }
  : unknown;
/** What the operation must have is needed here, and what it can have is allowed. */
type Need<O, K extends string> =
  Parameters<O> extends { [_ in K]: infer V }
    ? { [_ in K]: V }
    : Parameters<O> extends { [_ in K]?: infer V }
      ? { [_ in K]?: V }
      : unknown;
type Acting<O> =
  Parameters<O> extends { header: { "X-Acting-Profile-Id": string } }
    ? { acting: string }
    : { acting?: string };
type Options<O> = Need<O, "path"> &
  Need<O, "query"> &
  Sent<O> &
  Acting<O> & { signal?: AbortSignal };

type Problem = {
  title: string;
  status: number;
  code: string;
  errors?: { field: string; message: string }[];
};

/** An answer that says no. `code` comes from the API description: branch on it, never on text. */
export class Refused extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: { field: string; message: string }[];

  constructor(problem: Problem) {
    super(problem.title);
    this.name = "Refused";
    this.status = problem.status;
    this.code = problem.code;
    this.errors = problem.errors ?? [];
  }
}

const PATIENCE = 15_000;
const OFFLINE = {
  title: "Frikkinwave can't be reached",
  status: 0,
  code: "offline",
};

function address(
  path: string,
  parts: Record<string, unknown>,
  query: Record<string, unknown>,
) {
  const filled = path.replace(/\{(\w+)\}/g, (_, name) =>
    encodeURIComponent(String(parts[name])),
  );
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    for (const one of Array.isArray(value) ? value : [value]) {
      if (one !== undefined && one !== null) search.append(name, String(one));
    }
  }
  return `${API}${filled}${search.size ? `?${search}` : ""}`;
}

function csrf(): Record<string, string> {
  const found = /(?:^|; )csrf_token=([^;]*)/.exec(document.cookie);
  return found ? { "X-CSRF-Token": decodeURIComponent(found[1]) } : {};
}

type Loose = {
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
  acting?: string;
  signal?: AbortSignal;
};

async function send(
  method: Method,
  path: string,
  options: Loose,
): Promise<Response> {
  const limit = AbortSignal.timeout(PATIENCE);
  try {
    const response = await fetch(
      address(path, options.path ?? {}, options.query ?? {}),
      {
        method: method.toUpperCase(),
        credentials: "include",
        headers: {
          ...(method === "get" ? {} : csrf()),
          ...(options.body === undefined
            ? {}
            : { "Content-Type": "application/json" }),
          ...(options.acting ? { "X-Acting-Profile-Id": options.acting } : {}),
        },
        body:
          options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal
          ? AbortSignal.any([options.signal, limit])
          : limit,
      },
    );
    answered();
    return response;
  } catch (error) {
    if (options.signal?.aborted) throw error;
    look(); // the servers, or only this request?
    throw new Refused(OFFLINE);
  }
}

async function problem(response: Response): Promise<Problem> {
  try {
    const found = (await response.json()) as Partial<Problem>;
    if (typeof found.code === "string") {
      return { title: "", ...found, status: response.status, code: found.code };
    }
  } catch {
    // Not from a service: a gateway or a proxy answered.
  }
  return {
    title: "Something went wrong",
    status: response.status,
    code: "internal",
  };
}

/**
 * Asks the API. Paths, bodies and answers are checked against its description.
 *
 *     const profile = await api("get", "/v1/profiles/{profile_id}", { path: { profile_id } });
 */
export async function api<M extends Method, P extends Has<M>>(
  method: M,
  path: P,
  options: Options<Operation<P, M>>,
): Promise<Answer<P, M>> {
  const loose = options as Loose;
  // An access token lasts 15 minutes. With an old one, public pages answer as if nobody
  // were signed in, so it is renewed before it ends and not only when something fails.
  await keepSession();
  let response = await send(method, path, loose);
  if (response.status === 401 && hasSession() && (await refreshSession())) {
    response = await send(method, path, loose);
  }
  if (!response.ok) throw new Refused(await problem(response));
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as Answer<P, M>;
}

/** Ends the session here and there. Works with an access token that is over. */
export async function signOut(everywhere: boolean): Promise<void> {
  if (everywhere) await api("post", "/v1/auth/logout-all", {});
  else {
    const response = await send("post", "/v1/auth/logout", {});
    if (!response.ok) throw new Refused(await problem(response));
  }
}
