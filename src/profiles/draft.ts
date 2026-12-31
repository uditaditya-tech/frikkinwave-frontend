import type { Answer } from "@/api/client";
import type { components } from "@/api/schema/profile";

type Schemas = components["schemas"];
export type Kind = Schemas["ProfileType"];
export type Profile = Answer<"/v1/profiles/{profile_id}", "get">;
export type Skill = Schemas["SkillLevel"];
export type Played = { id: string; name: string; skill: Skill };
type Item = { id: string; name: string };

/** What is written in the form. Numbers stay text until they are sent. */
export type Draft = {
  kind: Kind;
  handle: string;
  display_name: string;
  bio: string;
  city: string;
  country: string;
  genres: Item[];
  share: boolean;
  years: string;
  instruments: Played[];
  formed_on: string;
  show_past_members: boolean;
  accepts_join_requests: boolean;
  area: string;
  address: string;
  position: string;
  is_address_public: boolean;
  rate: string;
  currency: string;
  capacity: string;
};
export type Wrong = Partial<Record<keyof Draft, string>>;

export function blank(kind: Kind): Draft {
  return {
    kind,
    handle: "",
    display_name: "",
    bio: "",
    city: "",
    country: "",
    genres: [],
    share: true,
    years: "",
    instruments: [],
    formed_on: "",
    show_past_members: false,
    accepts_join_requests: true,
    area: "",
    address: "",
    position: "",
    is_address_public: false,
    rate: "",
    currency: "",
    capacity: "",
  };
}

export function fromProfile(profile: Profile): Draft {
  const { musician, band, jampad, venue } = profile;
  const place = jampad ?? venue;
  return {
    ...blank(profile.type),
    handle: profile.handle,
    display_name: profile.display_name,
    bio: profile.bio,
    city: profile.city,
    country: profile.country,
    genres: profile.genres,
    years: musician?.experience_years?.toString() ?? "",
    instruments:
      musician?.instruments.map((one) => ({
        ...one.instrument,
        skill: one.skill_level,
      })) ?? [],
    formed_on: band?.formed_on ?? "",
    show_past_members: band?.show_past_members ?? false,
    accepts_join_requests: band?.accepts_join_requests ?? true,
    area: jampad?.area ?? "",
    address: place?.address ?? "",
    position: place ? `${place.lat}, ${place.lng}` : "",
    is_address_public: jampad?.is_address_public ?? false,
    rate: jampad?.hourly_rate?.amount ?? "",
    currency: jampad?.hourly_rate?.currency ?? "",
    capacity: place?.capacity?.toString() ?? "",
  };
}

/** "The Paper Teacups" becomes the_paper_teacups. Other scripts give nothing: people choose. */
export function suggestHandle(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
}

/** "28.5702, 77.3261", as map apps copy it. */
export function readPosition(
  text: string,
): { lat: number; lng: number } | undefined {
  const found =
    /^\s*\(?\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?\s*$/.exec(
      text,
    );
  if (!found) return undefined;
  const [lat, lng] = [Number(found[1]), Number(found[2])];
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : undefined;
}

const isWhole = (text: string, least: number, most: number) =>
  /^\d+$/.test(text.trim()) && Number(text) >= least && Number(text) <= most;

/** What can be seen to be wrong before asking the API, which checks everything again. */
export function check(draft: Draft): Wrong {
  const wrong: Wrong = {};
  if (!draft.display_name.trim()) wrong.display_name = "A name is needed";
  if (!/^[a-z0-9_]{3,30}$/.test(draft.handle)) {
    wrong.handle = "Use 3 to 30 small letters (a to z), numbers or _";
  }
  if (!draft.city.trim()) wrong.city = "Which city?";
  if (!draft.country) wrong.country = "Which country?";
  if (
    draft.kind === "musician" &&
    draft.years.trim() &&
    !isWhole(draft.years, 0, 100)
  ) {
    wrong.years = "A number from 0 to 100, or leave it empty";
  }
  if (draft.kind === "jampad" || draft.kind === "venue") {
    if (!draft.address.trim()) wrong.address = "An address is needed";
    if (!readPosition(draft.position)) {
      wrong.position =
        "Two numbers with a comma between them, such as 28.5702, 77.3261";
    }
    if (draft.capacity.trim() && !isWhole(draft.capacity, 1, 2_147_483_647)) {
      wrong.capacity = "A number above 0, or leave it empty";
    }
  }
  if (draft.kind === "jampad") {
    if (!draft.area.trim()) wrong.area = "Which part of the city?";
    if (draft.rate.trim() && !/^\d{1,8}(\.\d{1,2})?$/.test(draft.rate.trim())) {
      wrong.rate = "A price such as 400 or 12.50, or leave it empty";
    }
    if (draft.rate.trim() && !/^[A-Z]{3}$/.test(draft.currency)) {
      wrong.currency = "Three capital letters, such as INR";
    }
  }
  return wrong;
}

const numberOrNull = (text: string) => (text.trim() ? Number(text) : null);

function details(draft: Draft) {
  if (draft.kind === "musician") {
    return {
      musician: {
        experience_years: numberOrNull(draft.years),
        instruments: draft.instruments.map((one) => ({
          instrument_id: one.id,
          skill_level: one.skill,
        })),
      },
    };
  }
  if (draft.kind === "band") {
    return {
      band: {
        formed_on: draft.formed_on || null,
        show_past_members: draft.show_past_members,
        accepts_join_requests: draft.accepts_join_requests,
      },
    };
  }
  const position = readPosition(draft.position);
  if (!position) throw new Error("check() comes first");
  const place = {
    address: draft.address,
    ...position,
    capacity: numberOrNull(draft.capacity),
  };
  if (draft.kind === "venue") return { venue: place };
  return {
    jampad: {
      ...place,
      area: draft.area,
      is_address_public: draft.is_address_public,
      hourly_rate: draft.rate.trim()
        ? { amount: draft.rate.trim(), currency: draft.currency }
        : null,
    },
  };
}

function common(draft: Draft) {
  return {
    handle: draft.handle,
    display_name: draft.display_name,
    bio: draft.bio,
    city: draft.city,
    country: draft.country,
    genre_ids: draft.genres.map((one) => one.id),
    ...details(draft),
  };
}

export function toCreate(draft: Draft): Schemas["CreateProfile"] {
  // The generated type cannot tell which details belong to which kind. The API can.
  return {
    ...common(draft),
    type: draft.kind,
    share_to_feed: draft.share,
  } as Schemas["CreateProfile"];
}

export function toUpdate(
  draft: Draft,
  version: number,
): Schemas["UpdateProfile"] {
  return { ...common(draft), version };
}

const FIELDS: Record<string, keyof Draft> = {
  genre_ids: "genres",
  experience_years: "years",
  lat: "position",
  lng: "position",
  hourly_rate: "rate",
};

/** Puts what the API found wrong next to the right fields. */
export function fromApi(errors: { field: string; message: string }[]): Wrong {
  const wrong: Wrong = {};
  for (const { field, message } of errors) {
    const parts = field.split(".");
    const name = ["musician", "band", "jampad", "venue"].includes(parts[0])
      ? parts[1]
      : parts[0];
    if (name) wrong[FIELDS[name] ?? (name as keyof Draft)] = message;
  }
  return wrong;
}
