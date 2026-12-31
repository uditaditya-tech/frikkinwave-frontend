import {
  ask,
  eventually,
  expect,
  JAMPAD,
  makeProfile,
  test,
  visible,
} from "./people";

test("a musician looks for people to jam with, changes it and closes it", async ({
  signedIn: page,
  account,
  browser,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const pad = await makeProfile(account, "jampad", "Test Pad", JAMPAD);
  const band = await makeProfile(account, "band", "The Testers");
  await eventually(() =>
    ask(account, "GET", `/v1/engagement?target=profile:${pad.id}`),
  );
  await page.goto("/jams/new");
  await page.getByLabel("What do you want to play?").fill("Slow blues in E");
  await page.getByLabel("Open until").fill("");
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(visible(page, "Until which day?")).toBeVisible();
  const day = new Date(Date.now() + 5 * 86_400_000).toLocaleDateString("en-CA");
  await page.getByLabel("Open until").fill(day);

  // A band is not a place.
  await page.getByLabel(/^Where/).fill(`@${band.handle}`);
  await page.getByRole("button", { name: "Find" }).click();
  await expect(visible(page, "Nothing found.")).toBeVisible();
  await page.getByLabel(/^Where/).fill(`@${pad.handle}`);
  await page.getByRole("button", { name: "Find" }).click();
  await page.getByRole("button", { name: /Add Test Pad/ }).click();
  await page.getByRole("button", { name: "Post it" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Slow blues in E" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/jams\/[\w-]{36}$/);
  await expect(visible(page, "Closes in 5 days")).toBeVisible();
  await expect(page.getByRole("link", { name: "Test Pad" })).toBeVisible();
  const address = page.url();

  await page.getByRole("link", { name: "Edit" }).click();
  const title = page
    .getByLabel("What do you want to play?")
    .filter({ visible: true });
  await expect(title).toHaveValue("Slow blues in E");
  await expect(
    page.getByLabel("Open until").filter({ visible: true }),
  ).toHaveValue(day);
  await title.fill("Fast blues in E");
  await page.getByRole("button", { name: "Remove Test Pad" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Fast blues in E" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Test Pad" })).toBeHidden();

  // It is on the public page, and the form is empty for the next one.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/@${asha.handle}`);
  await stranger.getByRole("link", { name: "Fast blues in E" }).click();
  await expect(stranger).toHaveURL(address);
  await expect(stranger.getByRole("button", { name: "Close it" })).toBeHidden();
  await page.getByRole("link", { name: "Post", exact: true }).click();
  await page.getByRole("link", { name: "Look for people to jam with" }).click();
  await expect(title).toHaveValue("");

  await page.goto(address);
  await page.getByRole("button", { name: "Close it" }).click();
  await page.getByRole("button", { name: "Yes, close it" }).click();
  await expect(visible(page, "Closed")).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit" })).toBeHidden();
  await stranger.goto(`/@${asha.handle}`);
  await expect(stranger.getByRole("heading", { name: "Posts" })).toBeVisible();
  await expect(
    stranger.getByRole("link", { name: "Fast blues in E" }),
  ).toBeHidden();
});

test("a double click posts one audition", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const band = await makeProfile(account, "band", "The Testers");
  await eventually(() =>
    ask(account, "GET", `/v1/engagement?target=profile:${band.id}`),
  );
  await page.goto("/you");
  await page.getByRole("banner").getByRole("button").first().click();
  await page.getByRole("button", { name: /^The Testers/ }).click();
  await page.goto("/auditions/new");
  await page.getByLabel("Who are you looking for?").fill("A singer");
  await page.getByRole("button", { name: "Post it" }).dblclick();
  await expect(
    page.getByRole("heading", { level: 1, name: "A singer" }),
  ).toBeVisible();
  const { items } = await ask<{ items: unknown[] }>(
    account,
    "GET",
    `/v1/opportunities?author_profile_id=${band.id}`,
  );
  expect(items).toHaveLength(1);
});
