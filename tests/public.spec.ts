import { API } from "../src/config";
import {
  another,
  ask,
  eventually,
  expect,
  JAMPAD,
  makeProfile,
  test,
  visible,
} from "./people";
import { CORS } from "./red";

test("a visitor reads a profile, and is asked to sign in before following", async ({
  page: visitor,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test", {
    bio: "I play.\n<img src=x onerror=alert(1)>",
  });
  await visitor.goto(`/@${asha.handle}`);
  await expect(
    visitor.getByRole("heading", { level: 1, name: "Asha Test" }),
  ).toBeVisible();
  await expect(visitor).toHaveTitle("Asha Test · Frikkinwave");
  await expect(visible(visitor, "<img src=x onerror=alert(1)>")).toBeVisible();
  await expect(visible(visitor, "0 followers")).toBeVisible();
  await visitor.getByRole("button", { name: "Follow" }).click();
  await expect(visitor).toHaveURL(
    `/sign-in?return_to=${encodeURIComponent(`/@${asha.handle}`)}`,
  );
});

test("a profile that does not exist says so", async ({ page }) => {
  for (const path of [
    "/@nobody_has_this_1",
    "/@..",
    "/posts/1",
    "/concerts/x",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Wrong venue" }),
      path,
    ).toBeVisible();
  }
  expect((await page.goto("/nothing"))?.status()).toBe(404);
});

test("the address of a rehearsal room stays with its owner", async ({
  signedIn: page,
  account,
  browser,
}) => {
  const pad = await makeProfile(account, "jampad", "Test Pad", JAMPAD);
  await page.goto(`/@${pad.handle}`);
  await expect(visible(page, /4 Secret Lane/)).toBeVisible();
  await expect(
    visible(page, "Only you see the address. Others see the area."),
  ).toBeVisible();
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/@${pad.handle}`);
  await expect(visible(visitor, "Hauz Khas")).toBeVisible();
  await expect(visitor.getByText(/Secret Lane/)).toHaveCount(0);
});

test("following counts at once, and is taken back if it fails", async ({
  signedIn: page,
  account,
}) => {
  const me = await makeProfile(account, "musician", "Asha Test");
  const { account: other } = await another(page);
  const ravi = await makeProfile(other, "musician", "Ravi Test");
  const followed = async () => {
    const { items } = await ask<{
      items: { followed: boolean; follower_count: number }[];
    }>(
      account,
      "GET",
      `/v1/engagement?target=profile:${ravi.id}`,
      undefined,
      me.id,
    );
    return `${items[0].followed} ${items[0].follower_count}`;
  };
  await eventually(() =>
    ask(account, "PUT", `/v1/follows/profile/${ravi.id}`, undefined, me.id),
  );
  await expect.poll(followed).toBe("true 1"); // counted a moment later

  await page.goto(`/@${me.handle}`);
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  // Nobody follows themselves.
  await expect(page.getByRole("button", { name: /^Follow/ })).toBeHidden();

  await page.goto(`/@${ravi.handle}`);
  const follow = page
    .getByRole("button", { name: /^Follow/ })
    .filter({ visible: true });
  await expect(follow).toHaveText("Following");
  await expect(visible(page, "1 follower")).toBeVisible();
  await page.route(`${API}/v1/follows/**`, (route) =>
    route.request().method() === "OPTIONS"
      ? route.fallback()
      : route.fulfill({
          status: 503,
          headers: CORS,
          json: { code: "unavailable" },
        }),
  );
  await follow.click();
  await expect(visible(page, /can’t be reached right now/)).toBeVisible();
  await expect(follow).toHaveText("Following");
  await expect(visible(page, "1 follower")).toBeVisible();

  await page.unroute(`${API}/v1/follows/**`);
  await follow.click();
  await expect(follow).toHaveText("Follow");
  await expect(visible(page, "0 followers")).toBeVisible();
  await expect.poll(followed).toBe("false 0");
  await follow.click();
  await expect(follow).toHaveText("Following");
  await expect(visible(page, "1 follower")).toBeVisible();
  await expect.poll(followed).toBe("true 1");
});

test("a musician shows videos, and YouTube is asked only after a click", async ({
  signedIn: page,
  account,
}) => {
  const me = await makeProfile(account, "musician", "Asha Test");
  const asked: string[] = [];
  await page.route(/youtube|ytimg|googlevideo/, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "a video" });
  });
  await page.goto(`/you/${me.id}`);
  const link = page.getByLabel("Link to a YouTube video");
  await link.fill("https://example.com/watch?v=dQw4w9WgXcQ");
  await page.getByLabel("Title of the video").fill("Live in Delhi");
  await page.getByRole("button", { name: "Add the video" }).click();
  await expect(link).toHaveAttribute("aria-invalid", "true");
  await link.fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.getByRole("button", { name: "Add the video" }).click();
  await expect(
    page.getByRole("button", { name: "Remove Live in Delhi" }),
  ).toBeVisible();
  await expect(link).toHaveValue("");

  await page.getByRole("link", { name: "See your page" }).click();
  await expect(
    page.getByRole("button", { name: /Play Live in Delhi/ }),
  ).toBeVisible();
  expect(asked).toEqual([]);
  await page.getByRole("button", { name: /Play Live in Delhi/ }).click();
  await expect(page.frameLocator("iframe").getByText("a video")).toBeVisible();
  expect(asked[0]).toContain(
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  );

  await page.goto(`/you/${me.id}`);
  await page.getByRole("button", { name: "Remove Live in Delhi" }).click();
  await expect(
    page.getByRole("button", { name: "Remove Live in Delhi" }),
  ).toBeHidden();
});
