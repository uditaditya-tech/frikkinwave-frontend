import { API } from "../src/config";
import {
  another,
  ask,
  eventually,
  expect,
  type Made,
  makeProfile,
  test,
  VENUE,
  visible,
  waitForSocial,
} from "./people";
import { CORS } from "./red";

type Concert = {
  id: string;
  title: string;
  starts_at: string;
  version: number;
  performer_band_ids: string[];
};

function announce(
  account: Parameters<typeof ask>[0],
  venue: Made,
  bands: Made[],
  title = "Loud Night",
) {
  return eventually(() =>
    ask<Concert>(
      account,
      "POST",
      "/v1/concerts",
      {
        client_request_id: crypto.randomUUID(),
        title,
        description: "Doors at 7",
        starts_at: new Date(Date.now() + 9 * 86_400_000).toISOString(),
        time_zone: "Asia/Kolkata",
        performer_band_ids: bands.map((one) => one.id),
        share_to_feed: false,
      },
      venue.id,
    ),
  );
}

test("a venue announces a concert, changes it and cancels it", async ({
  signedIn: page,
  account,
  browser,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const band = await makeProfile(account, "band", "The Testers");
  const venue = await makeProfile(account, "venue", "Test Hall", VENUE);
  await eventually(() =>
    ask(account, "GET", `/v1/engagement?target=profile:${band.id}`),
  );
  await page.goto("/you");
  await page.getByRole("banner").getByRole("button").first().click();
  await page.getByRole("button", { name: /^Test Hall/ }).click();
  await page.goto("/create");
  await page.getByRole("link", { name: "Announce a concert" }).click();

  await page.getByRole("button", { name: "Announce it" }).click();
  await expect(visible(page, "A name is needed")).toBeVisible();
  await expect(page.getByLabel("Name of the concert")).toBeFocused();

  await page.getByLabel("Name of the concert").fill("Loud Night");
  await page.getByLabel("Starts").fill("2020-01-01T19:00");
  await page.getByRole("button", { name: "Announce it" }).click();
  await expect(visible(page, "That is already over")).toBeVisible();
  // Summer in Berlin: two hours ahead of London's zero.
  const year = new Date().getFullYear() + 1;
  await page.getByLabel("Starts").fill(`${year}-07-10T19:30`);
  await page.getByLabel("Time zone").selectOption("Europe/Berlin");
  await page.getByLabel(/^Bands/).fill(`@${band.handle}`);
  await page.getByLabel(/^Bands/).press("Enter");
  await page.getByRole("button", { name: /Add The Testers/ }).click();
  await page.getByRole("button", { name: "Announce it" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Loud Night" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/concerts\/[\w-]{36}$/);
  await expect(visible(page, "(Berlin time)")).toBeVisible();
  await expect(visible(page, "19:30")).toBeVisible();
  const id = page.url().split("/").pop() as string;
  const made = await ask<Concert>(account, "GET", `/v1/concerts/${id}`);
  expect(new Date(made.starts_at).toISOString()).toBe(
    `${year}-07-10T17:30:00.000Z`,
  );
  expect(made.performer_band_ids).toEqual([band.id]);

  // Anybody may open it, and sees no way to change it.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(page.url());
  await expect(
    stranger.getByRole("link", { name: "The Testers" }),
  ).toBeVisible();
  await expect(stranger.getByRole("link", { name: "Edit" })).toBeHidden();
  await expect(
    stranger.getByRole("button", { name: "Cancel the concert" }),
  ).toBeHidden();

  // Somebody else at the venue saves first. Nothing of theirs is lost.
  await page.getByRole("link", { name: "Edit" }).click();
  const name = page.getByLabel("Name of the concert").filter({ visible: true });
  await expect(name).toHaveValue("Loud Night");
  await ask(
    account,
    "PATCH",
    `/v1/concerts/${id}`,
    { version: made.version, title: "Louder Night" },
    venue.id,
  );
  await name.fill("Quiet Night");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(visible(page, /Somebody changed this concert/)).toBeVisible();
  await page.getByRole("button", { name: "Load their version" }).click();
  await expect(name).toHaveValue("Louder Night");
  await name.fill("Loudest Night");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Loudest Night" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cancel the concert" }).click();
  await expect(page.getByRole("button", { name: "No, go back" })).toBeFocused();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(visible(page, "This concert is cancelled.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit" })).toBeHidden();
});

test("a band takes itself off a concert, and cannot be added again", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const venue = await makeProfile(account, "venue", "Test Hall", VENUE);
  const others = await another(page);
  await makeProfile(others.account, "musician", "Ravi Test");
  const band = await makeProfile(others.account, "band", "The Leavers");
  const concert = await announce(account, venue, [band]);

  await others.page.goto(`/concerts/${concert.id}`);
  await expect(
    others.page.getByRole("link", { name: "The Leavers" }),
  ).toBeVisible();
  await expect(
    others.page.getByRole("button", { name: "Take our band off" }),
  ).toBeHidden();
  await others.page.getByRole("banner").getByRole("button").first().click();
  await others.page.getByRole("button", { name: /^The Leavers/ }).click();
  await others.page.getByRole("button", { name: "Take our band off" }).click();
  await others.page.getByRole("button", { name: "Yes, take us off" }).click();
  await expect(
    others.page.getByRole("heading", { name: "On stage" }),
  ).toBeHidden();

  await page.goto(`/concerts/${concert.id}/edit`);
  await page.getByRole("banner").getByRole("button").first().click();
  await page.getByRole("button", { name: /^Test Hall/ }).click();
  await page.goto(`/concerts/${concert.id}/edit`);
  await page.getByLabel(/^Bands/).fill(`@${band.handle}`);
  await page.getByRole("button", { name: "Find" }).click();
  await page.getByRole("button", { name: /Add The Leavers/ }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(visible(page, /took itself off this concert/)).toBeVisible();
});

test("only a venue can announce a concert, and only its own can be edited", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  await page.goto("/concerts/new");
  await expect(visible(page, /Only a venue can do this/)).toBeVisible();

  const others = await another(page);
  const venue = await makeProfile(others.account, "venue", "Their Hall", VENUE);
  const concert = await announce(others.account, venue, []);
  await page.goto(`/concerts/${concert.id}/edit`);
  await expect(
    page.getByRole("heading", { name: "Wrong venue" }),
  ).toBeVisible();
});

test("your like stays counted, although the API counts it a moment later", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const venue = await makeProfile(account, "venue", "Test Hall", VENUE);
  const concert = await announce(account, venue, []);
  await waitForSocial(account, venue, concert.id);
  await page.route(`${API}/v1/engagement**`, (route) =>
    route.fulfill({
      headers: CORS,
      json: {
        items: new URL(route.request().url()).searchParams
          .getAll("target")
          .map((target) => ({
            target,
            like_count: 5,
            comment_count: 0,
            follower_count: 0,
            liked: false,
            followed: false,
          })),
      },
    }),
  );
  await page.goto(`/concerts/${concert.id}`);
  await page.getByRole("button", { name: "Like, 5 likes" }).click();
  await expect(
    page.getByRole("button", { name: "Like, 6 likes" }),
  ).toBeVisible();
  await page.getByLabel("Your comment").fill("Loud!");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(visible(page, "Loud!")).toBeVisible();
  await expect(visible(page, "1 comment")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Like, 6 likes" }),
  ).toBeVisible();
});
