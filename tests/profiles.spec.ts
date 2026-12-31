import type { Page } from "@playwright/test";
import {
  ask,
  expect,
  makeAccount,
  makeProfile,
  newHandle,
  test,
} from "./people";

type Seen = {
  id: string;
  display_name: string;
  bio: string;
  genres: { name: string }[];
  musician?: {
    experience_years: number | null;
    instruments: { instrument: { name: string }; skill_level: string }[];
  };
  jampad?: {
    address: string | null;
    lat: number;
    lng: number;
    hourly_rate: unknown;
  };
};

/** Next.js keeps the page before this one in the document, hidden. */
function field(page: Page, name: string | RegExp) {
  return page.getByLabel(name, { exact: true }).filter({ visible: true });
}

async function add(page: Page, list: string, typed: string, name: string) {
  const box = page.getByRole("combobox", { name: `Add to ${list}` });
  await box.fill(typed);
  await expect(page.getByRole("option", { name, exact: true })).toBeVisible();
  await box.press("Enter");
}

async function basics(page: Page, name: string, handle: string) {
  await field(page, /^(Your name|Band name|Name)$/).fill(name);
  await field(page, "Handle").fill(handle);
  await field(page, "City").fill("Delhi");
  await field(page, "Country").selectOption("IN");
}

test("somebody new creates their musician profile, then a band", async ({
  signedIn: page,
  account,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL("/new");
  await expect(
    page.getByRole("heading", { name: "Who are you?" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: /Band/ })).toBeDisabled();

  const handle = newHandle();
  await field(page, "Your name").fill("Zoë D’Souza");
  await expect(field(page, "Handle")).toHaveValue("zoe_d_souza");
  await basics(page, "Zoë D’Souza", handle);
  await field(page, "About").fill("Looking for a <b>loud</b> band.");
  await add(page, "instruments", "drum", "Drums");
  await field(page, "How well you play: Drums").selectOption("professional");
  await add(page, "genres", "jazz", "Jazz");
  await field(page, "Years of playing").fill("12");
  await page.getByRole("button", { name: "Create musician" }).click();

  await expect(page).toHaveURL(/\/you\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { name: "Zoë D’Souza" }),
  ).toBeVisible();
  const made = await ask<Seen>(
    account,
    "GET",
    `/v1/profiles/by-handle/${handle}`,
  );
  expect(made).toMatchObject({
    bio: "Looking for a <b>loud</b> band.",
    genres: [{ name: "Jazz" }],
    musician: {
      experience_years: 12,
      instruments: [
        { instrument: { name: "Drums" }, skill_level: "professional" },
      ],
    },
  });

  await page.getByRole("banner").getByRole("button").first().click();
  await page.getByRole("link", { name: "Create a profile" }).click();
  // The page is still the one from before, but not its form.
  await expect(page.getByRole("radio", { name: /Musician/ })).toBeDisabled();
  await expect(
    page.getByRole("button", { name: /^Create|Saving/ }),
  ).toHaveCount(0);
  await page.getByText("Run by its admins together").click();
  await basics(page, "The Loud Ones", newHandle());
  await page.getByRole("button", { name: "Create band" }).click();
  await expect(
    page.getByRole("heading", { name: "The Loud Ones" }),
  ).toBeVisible();
  // Whoever creates a band goes on as that band.
  await expect(page.getByRole("banner")).toContainText("The Loud Ones");
});

test("a rehearsal room keeps its address to itself", async ({
  signedIn: page,
  account,
}) => {
  const handle = newHandle();
  await page.goto("/new");
  await page.getByText("A room where people rehearse").click();
  await basics(page, "Basement Nine", handle);
  await field(page, "Area").fill("Sector 18");
  await field(page, "Address").fill("Plot 9, behind the bakery");
  await field(page, "Position on the map").fill("somewhere");
  await page.getByRole("button", { name: "Create jam pad" }).click();
  await expect(field(page, "Position on the map")).toBeFocused();
  await expect(page.getByText("Two numbers with a comma")).toBeVisible();

  await field(page, "Position on the map").fill("28.57021, 77.32612");
  await field(page, "Price for an hour").fill("400");
  await field(page, "Currency").fill("inr");
  await page.getByRole("button", { name: "Create jam pad" }).click();
  await expect(
    page.getByRole("heading", { name: "Basement Nine" }),
  ).toBeVisible();
  await expect(field(page, "Address")).toHaveValue("Plot 9, behind the bakery");

  const mine = await ask<Seen>(
    account,
    "GET",
    `/v1/profiles/by-handle/${handle}`,
  );
  expect(mine.jampad?.hourly_rate).toEqual({
    amount: "400.00",
    currency: "INR",
  });
  const others = await ask<Seen>(
    makeAccount(),
    "GET",
    `/v1/profiles/by-handle/${handle}`,
  );
  expect(others.jampad).toMatchObject({
    address: null,
    lat: 28.57,
    lng: 77.33,
  });
});

test("mistakes are shown at their field, also those only the API finds", async ({
  signedIn: page,
}) => {
  const taken = await makeProfile(makeAccount(), "musician", "First");
  await page.goto("/new");
  await page.getByRole("button", { name: "Create musician" }).click();
  await expect(field(page, "Your name")).toBeFocused();
  await expect(page.getByText("A name is needed")).toBeVisible();

  await basics(page, "Second", taken.handle);
  await page.getByRole("button", { name: "Create musician" }).click();
  await expect(page.getByText("Somebody else has this one")).toBeVisible();
  await expect(field(page, "Handle")).toBeFocused();
  await expect(field(page, "Your name")).toHaveValue("Second"); // nothing is lost
  await field(page, "Handle").fill(newHandle());
  await page.getByRole("button", { name: "Create musician" }).click();
  await expect(page).toHaveURL(/\/you\/[0-9a-f-]{36}$/);
});

test("editing saves what changed, and never over somebody else's edit", async ({
  signedIn: page,
  account,
}) => {
  const made = await makeProfile(account, "musician", "Before");
  await page.goto(`/you/${made.id}`);
  await field(page, "Your name").fill("After");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Saved." }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("After");

  // It says so until something else is typed.
  await field(page, "City").fill("Delhi 6");
  await expect(page.getByText("Saved.")).toHaveCount(0);
  await field(page, "City").fill("Delhi");

  // Another device saves while this form is open.
  await ask(account, "PATCH", `/v1/profiles/${made.id}`, {
    version: 2,
    bio: "From my phone",
  });
  await field(page, "City").fill("Noida");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Somebody changed this" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Load their version" }).click();
  await expect(field(page, "About")).toHaveValue("From my phone");
  await expect(field(page, "City")).toHaveValue("Delhi");
  await field(page, "City").fill("Noida");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Saved." }),
  ).toBeVisible();
  const now = await ask(account, "GET", `/v1/profiles/${made.id}`);
  expect(now).toMatchObject({
    display_name: "After",
    bio: "From my phone",
    city: "Noida",
  });
});

test("a double click creates one profile", async ({
  signedIn: page,
  account,
}) => {
  await page.goto("/new");
  await page.getByText("A place that puts on concerts").click();
  await basics(page, "Twice", newHandle());
  await field(page, "Address").fill("1 Main Street");
  await field(page, "Position on the map").fill("28.5, 77.3");
  let sent = 0;
  page.on("request", (one) => {
    if (one.method() === "POST" && one.url().endsWith("/v1/profiles"))
      sent += 1;
  });
  await page.getByRole("button", { name: "Create venue" }).dblclick();
  await expect(page).toHaveURL(/\/you\/[0-9a-f-]{36}$/);
  const mine = await ask<{ items: Seen[] }>(account, "GET", "/v1/me/profiles");
  expect(mine.items).toHaveLength(1);
  expect(sent).toBe(1);
});

test("somebody else's profile cannot be edited", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Me");
  const theirs = await makeProfile(makeAccount(), "musician", "Them");
  await page.goto(`/you/${theirs.id}`);
  await expect(
    page.getByRole("heading", { name: "Wrong venue" }),
  ).toBeVisible();
});

test("the form works with the keyboard alone", async ({
  signedIn: page,
}, info) => {
  test.skip(info.project.name === "phone", "phones have no Tab key");
  await page.goto("/new");
  await page.getByRole("combobox", { name: "Add to instruments" }).focus();
  await page.keyboard.type("gui");
  const options = page
    .getByRole("listbox", { name: "Instruments" })
    .getByRole("option");
  await expect(options.nth(1)).toBeVisible();
  const second = await options.nth(1).innerText();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(`How well you play: ${second}`)).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await expect(
    page.getByRole("button", { name: `Remove ${second}` }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(`How well you play: ${second}`)).toHaveCount(0);
});
