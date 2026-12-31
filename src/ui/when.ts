const DAY = 86_400_000;
const soon = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;

function parts(at: Date, zone: string) {
  const found = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (type: string) =>
    found.find((one) => one.type === type)?.value ?? "";
  return {
    day: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
    seconds: get("second"),
  };
}

/** How many midnights lie between now and then, for somebody in that zone. */
function daysUntil(at: Date, zone: string, now: Date): number {
  return Math.round(
    (Date.parse(parts(at, zone).day) - Date.parse(parts(now, zone).day)) / DAY,
  );
}

/** "Tomorrow, 19:00" for what is close, otherwise "Fri, 16 Jan, 19:00". Always the time there. */
export function concertTime(
  iso: string,
  zone: string,
  now = new Date(),
): string {
  const at = new Date(iso);
  const { day, time } = parts(at, zone);
  const days = daysUntil(at, zone, now);
  if (Math.abs(days) <= 1) {
    const word = soon.format(days, "day");
    return `${word[0].toUpperCase()}${word.slice(1)}, ${time}`;
  }
  const sameYear = day.slice(0, 4) === parts(now, zone).day.slice(0, 4);
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: sameYear && days >= 0 ? undefined : "numeric",
  }).format(at);
  return `${date}, ${time}`;
}

/** "Berlin time", when it is not the reader's own. */
export function zoneNote(zone: string): string {
  return zone === HERE
    ? ""
    : `${zone.split("/").pop()?.replaceAll("_", " ")} time`;
}

export function ago(iso: string, now = Date.now()): string {
  const seconds = (Date.parse(iso) - now) / 1000;
  if (seconds > -60) return "just now";
  if (seconds > -3600) return soon.format(Math.round(seconds / 60), "minute");
  if (seconds > -86_400) return soon.format(Math.round(seconds / 3600), "hour");
  if (seconds > -7 * 86_400)
    return soon.format(Math.round(seconds / 86_400), "day");
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(
    new Date(iso),
  );
}

export function closes(iso: string, now = new Date()): string {
  const days = daysUntil(new Date(iso), HERE, now);
  if (Date.parse(iso) <= now.getTime()) return "Closed";
  return days <= 30
    ? `Closes ${soon.format(days, "day")}`
    : `Open until ${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(iso))}`;
}

/** For a field: "2027-01-16T19:00", as the clocks there show it. */
export function toLocal(iso: string, zone: string): string {
  const { day, time } = parts(new Date(iso), zone);
  return `${day}T${time}`;
}

/** The moment at which the clocks there show this. */
export function fromLocal(local: string, zone: string): string {
  const wanted = Date.parse(`${local}:00Z`);
  let at = wanted;
  // The offset depends on the moment, which depends on the offset. Twice settles it.
  for (let step = 0; step < 2; step++) {
    const { day, time, seconds } = parts(new Date(at), zone);
    at += wanted - Date.parse(`${day}T${time}:${seconds}Z`);
  }
  return new Date(at).toISOString();
}
