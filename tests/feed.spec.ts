import { API } from "../src/config";
import {
  another,
  ask,
  eventually,
  expect,
  makeProfile,
  test,
  VENUE,
  visible,
  waitForSocial,
} from "./people";
import { CORS } from "./red";

// A quiet country, so that what others do nearby does not fill the feed.
const FAR = { city: "Fakaofo", country: "TK" };

test("the feed shows what those you follow do, and what is said about it", async ({
  signedIn: page,
  account,
}) => {
  const me = await makeProfile(account, "musician", "Asha Test", FAR);
  const others = await another(page);
  const venue = await makeProfile(others.account, "venue", "Far Hall", VENUE);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "What’s on" })).toBeVisible();

  await eventually(() =>
    ask(account, "PUT", `/v1/follows/profile/${venue.id}`, undefined, me.id),
  );
  const concert = await eventually(() =>
    ask<{ id: string }>(
      others.account,
      "POST",
      "/v1/concerts",
      {
        client_request_id: crypto.randomUUID(),
        title: "Far Out",
        starts_at: new Date(Date.now() + 9 * 86_400_000).toISOString(),
        time_zone: "Asia/Kolkata",
        performer_band_ids: [],
        share_to_feed: true,
      },
      venue.id,
    ),
  );
  await waitForSocial(others.account, venue, concert.id);
  const card = page.getByRole("article").filter({ hasText: "Far Out" });
  await expect(async () => {
    await page.getByRole("button", { name: "Look again" }).click();
    await expect(card).toBeVisible({ timeout: 1000 });
  }).toPass();

  await card.getByRole("button", { name: "Like, 0 likes" }).click();
  await expect(
    card.getByRole("button", { name: "Like, 1 like" }),
  ).toBeVisible();
  await card.getByRole("button", { name: "0 comments" }).click();

  // The answer to the first try is lost. The second one does not say it twice.
  let tries = 0;
  await page.route(`${API}/v1/comments`, async (route) => {
    if (route.request().method() !== "POST" || ++tries > 1)
      return route.fallback();
    await route.fetch();
    return route.abort();
  });
  await card.getByLabel("Your comment").fill("See you there");
  await card.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(
    card
      .getByRole("alert")
      .or(card.getByText(/can’t be reached/))
      .first(),
  ).toBeVisible();
  await expect(card.getByLabel("Your comment")).toHaveValue("See you there");
  await card.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(card.getByText("See you there", { exact: true })).toHaveCount(1);
  await expect(card.getByLabel("Your comment")).toHaveValue("");
  const said = await ask<{ items: unknown[] }>(
    account,
    "GET",
    `/v1/comments?target_type=concert&target_id=${concert.id}`,
  );
  expect(said.items).toHaveLength(1);

  // The page of the concert knows about the like.
  await card.getByRole("link", { name: "Far Out" }).click();
  await expect(
    page
      .getByRole("button", { name: "Like, 1 like" })
      .filter({ visible: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("what this site does not know is left out, and nothing comes twice", async ({
  signedIn: page,
  account,
}) => {
  const me = await makeProfile(account, "musician", "Asha Test", FAR);
  const actor = {
    id: me.id,
    type: "musician",
    handle: me.handle,
    display_name: "Ravi Test",
    avatar_url: null,
    city: "Delhi",
    country: "IN",
  };
  const item = (id: string, type: string, more = {}) => ({
    id,
    type,
    actor,
    reason: "following",
    occurred_at: new Date().toISOString(),
    engagement: null,
    [type]: undefined,
    ...more,
  });
  const news = item("n1", "news", {
    actor: null,
    news: {
      story_id: "0198a0a0-0000-7000-8000-000000000001",
      headline: "Band <b>returns</b>",
      sources: [
        { name: "Good Paper", url: "https://news.example/1" },
        { name: "Bad Paper", url: "javascript:alert(1)" },
      ],
    },
  });
  await page.route(`${API}/v1/feed**`, (route) => {
    const isSecond = route.request().url().includes("cursor=");
    return route.fulfill({
      headers: CORS,
      json: {
        items: isSecond
          ? [item("a", "profile_created"), item("b", "profile_created")]
          : [item("a", "profile_created"), item("x", "hologram"), news],
        next_cursor: isSecond ? null : "next",
        partial: isSecond,
      },
    });
  });
  await page.goto("/");
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(visible(page, "Band <b>returns</b>")).toBeVisible();
  await expect(page.getByRole("link", { name: /Good Paper/ })).toHaveAttribute(
    "href",
    "https://news.example/1",
  );
  await expect(visible(page, "Bad Paper")).toBeVisible();
  await expect(page.getByRole("link", { name: /Bad Paper/ })).toHaveCount(0);
  await expect(visible(page, /Some things are missing/)).toBeVisible();
});

test("when the feed cannot be loaded, it can be tried again", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test", FAR);
  await page.route(`${API}/v1/feed**`, (route) => route.abort());
  await page.goto("/");
  await expect(
    visible(page, "Your feed can’t be loaded right now."),
  ).toBeVisible({
    timeout: 20_000,
  });
  await page.unroute(`${API}/v1/feed**`);
  await page.route(`${API}/v1/feed**`, (route) =>
    route.fulfill({
      headers: CORS,
      json: { items: [], next_cursor: null, partial: false },
    }),
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(visible(page, /Nothing here yet/)).toBeVisible();
  await page.getByRole("link", { name: "Find somebody" }).click();
  await expect(page).toHaveURL("/search");
});
