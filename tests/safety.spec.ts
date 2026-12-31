import {
  another,
  ask,
  eventually,
  expect,
  MODERATOR,
  makeAccount,
  makeProfile,
  test,
  VENUE,
  visible,
  waitForSocial,
} from "./people";

test("somebody blocked can't write any more, until it is undone", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  await page.goto(`/@${ben.handle}`);
  await page.getByRole("button", { name: "Block", exact: true }).click();
  await page.getByRole("button", { name: "Block them" }).click();
  await expect(visible(page, /has blocked Ben Test/)).toBeVisible();

  await other.page.goto(`/messages/to/${asha.handle}`);
  await other.page.getByLabel("Your message").fill("Hello?");
  await other.page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(visible(other.page, "You can’t write to them.")).toBeVisible();
  await expect(visible(other.page, /You wrote: Hello\?/)).toBeVisible();

  await page.goto("/you");
  await page.getByRole("button", { name: "Unblock Ben Test" }).click();
  await expect(visible(page, "Blocked by Asha Test")).toBeHidden();
  await other.page.getByLabel("Your message").fill("Hello again");
  await other.page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(other.page).toHaveURL(/\/messages\/[\w-]{36}$/);
});

test("a reported comment is removed by a moderator, whom nobody else can imitate", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const venue = await makeProfile(other.account, "venue", "Test Hall", VENUE);
  const starts_at = new Date(Date.now() + 5 * 86_400_000).toISOString();
  const concert = await eventually(() =>
    ask<{ id: string }>(
      other.account,
      "POST",
      "/v1/concerts",
      {
        client_request_id: crypto.randomUUID(),
        title: "Test Night",
        starts_at,
        time_zone: "Asia/Kolkata",
        performer_band_ids: [],
        share_to_feed: false,
      },
      venue.id,
    ),
  );
  await waitForSocial(other.account, venue, concert.id);
  const words = `Buy cheap strings ${crypto.randomUUID()}`;
  await ask(
    other.account,
    "POST",
    "/v1/comments",
    {
      client_comment_id: crypto.randomUUID(),
      target_type: "concert",
      target_id: concert.id,
      body: words,
    },
    venue.id,
  );

  await page.goto(`/concerts/${concert.id}`);
  await page.getByRole("button", { name: "Report this comment" }).click();
  await page.getByRole("button", { name: "Send the report" }).click();
  await expect(visible(page, "Choose what is wrong")).toBeVisible();
  await page.getByLabel(/What is wrong/).selectOption("spam");
  await page.getByLabel(/Anything a moderator/).fill("Third time today");
  await page.getByRole("button", { name: "Send the report" }).click();
  await expect(visible(page, /A moderator will look at it/)).toBeVisible();

  await page.goto("/moderation");
  await expect(
    page.getByRole("heading", { level: 1, name: "Wrong venue" }),
  ).toBeVisible();

  const moderator = await another(page, makeAccount(MODERATOR));
  const { items } = await eventually(async () => {
    const found = await ask<{
      items: { id: string; evidence: { text: string } | null }[];
    }>(moderator.account, "GET", "/v1/moderation/cases?limit=100");
    if (!found.items.some((one) => one.evidence?.text === words))
      throw new Error("not yet");
    return found;
  });
  const found = items.find((one) => one.evidence?.text === words);
  await moderator.page.goto("/moderation");
  await expect(
    moderator.page.getByRole("link", { name: /reported/ }).first(),
  ).toBeVisible();
  await moderator.page.goto(`/moderation/${found?.id}`);
  await expect(visible(moderator.page, words)).toBeVisible();
  await expect(visible(moderator.page, "Third time today")).toBeVisible();
  await moderator.page
    .getByLabel("What happens with it?")
    .selectOption("remove_content");
  await moderator.page.getByRole("button", { name: "Decide" }).click();
  await expect(visible(moderator.page, /^Removed it/)).toBeVisible();
  await page.goto(`/concerts/${concert.id}`);
  await expect(visible(page, "Nobody has said anything yet.")).toBeVisible();
});

test("a ban needs a reason, and can be undone from the record", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  const note = `Fake profile ${crypto.randomUUID()}`;
  await eventually(() =>
    ask(account, "POST", "/v1/reports", {
      target_type: "profile",
      target_id: ben.id,
      reason: "impersonation",
      note,
    }),
  );
  const moderator = await another(page, makeAccount(MODERATOR));
  const { items } = await ask<{ items: { id: string; target_id: string }[] }>(
    moderator.account,
    "GET",
    "/v1/moderation/cases?limit=100",
  );
  const found = items.find((one) => one.target_id === ben.id);
  await moderator.page.goto(`/moderation/${found?.id}`);
  const what = moderator.page.getByLabel("What happens with it?");
  await expect(what.getByRole("option", { name: /^Remove/ })).toHaveCount(0);
  await what.selectOption("ban_user");
  await moderator.page.getByRole("button", { name: "Decide" }).click();
  await expect(visible(moderator.page, "A ban needs a reason")).toBeVisible();
  await moderator.page.getByLabel("Why?").fill(note);
  await moderator.page.getByRole("button", { name: "Decide" }).click();
  await expect(visible(moderator.page, /^Banned the person/)).toBeVisible();
  await page.goto(`/@${ben.handle}`);
  await expect(async () => {
    await page.reload();
    await expect(
      page.getByRole("heading", { level: 1, name: "Wrong venue" }),
    ).toBeVisible({ timeout: 1000 });
  }).toPass();

  await moderator.page.goto("/moderation");
  await moderator.page.getByRole("button", { name: "Record" }).click();
  const row = moderator.page.getByRole("listitem").filter({ hasText: note });
  await row.getByRole("button", { name: "Undo", exact: true }).click();
  await row.getByLabel("Why is it undone?").fill("It was really them");
  await row.getByRole("button", { name: "Undo it" }).click();
  await expect(row.getByText(/· undone/)).toBeVisible();
  await expect(async () => {
    await page.reload();
    await expect(
      page.getByRole("heading", { level: 1, name: "Ben Test" }),
    ).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test("an account is deleted only after typing the word, and then everything is gone", async ({
  signedIn: page,
  account,
  browser,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  await page.goto("/you");
  await page.getByRole("link", { name: "Delete your account" }).click();
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(visible(page, "Type “delete” to go on")).toBeVisible();
  await page.getByLabel(/^Type/).fill("Delete");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/deleted");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  const visitor = await (await browser.newContext()).newPage();
  await expect(async () => {
    await visitor.goto(`/@${asha.handle}`);
    await expect(
      visitor.getByRole("heading", { level: 1, name: "Wrong venue" }),
    ).toBeVisible({ timeout: 1000 });
  }).toPass();
});
