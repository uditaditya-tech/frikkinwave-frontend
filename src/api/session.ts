import { API } from "@/config";

// The tokens are in cookies that no script can read. What can be read is csrf_token, which
// lives as long as the session. So it also says whether somebody is signed in.
const RENEWED = "session_renewed_at";
const LIFE = 13 * 60_000; // two minutes before the access token ends

/** Differs for every session. */
export function sessionToken(): string | undefined {
  return /(?:^|; )csrf_token=([^;]*)/.exec(document.cookie)?.[1];
}

export function hasSession(): boolean {
  return sessionToken() !== undefined;
}

function isFresh(): boolean {
  const age = Date.now() - Number(localStorage.getItem(RENEWED) ?? 0);
  return age >= 0 && age < LIFE;
}

const listeners = new Set<() => void>();

/** Calls back when somebody signs in or out, here or in another tab. */
export function watchSession(changed: () => void): () => void {
  listeners.add(changed);
  window.addEventListener("focus", changed);
  window.addEventListener("storage", changed);
  return () => {
    listeners.delete(changed);
    window.removeEventListener("focus", changed);
    window.removeEventListener("storage", changed);
  };
}

export function sessionChanged(): void {
  for (const changed of listeners) changed();
}

async function renew(): Promise<boolean> {
  let response: Response;
  try {
    response = await fetch(`${API}/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": decodeURIComponent(sessionToken() ?? "") },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return false; // Offline. The session may still be good.
  }
  if (response.ok) localStorage.setItem(RENEWED, String(Date.now()));
  if (response.status === 401) {
    localStorage.removeItem(RENEWED);
    sessionChanged();
  }
  return response.ok;
}

let renewing: Promise<boolean> | undefined;

/** Once for all requests of this tab that wait for it. */
export function refreshSession(): Promise<boolean> {
  renewing ??= renew().finally(() => {
    renewing = undefined;
  });
  return renewing;
}

/**
 * Renews early, and only in one tab at a time, so that no tab sends a token that another one
 * has just used up. The others then see that it is done.
 */
export async function keepSession(): Promise<void> {
  if (!hasSession() || isFresh()) return;
  await navigator.locks.request("session", async () => {
    if (hasSession() && !isFresh()) await refreshSession();
  });
}
