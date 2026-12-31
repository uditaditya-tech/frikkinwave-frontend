import {
  another,
  ask,
  eventually,
  expect,
  makeProfile,
  test,
  visible,
} from "./people";

test("a band invites a musician, who joins, becomes admin and leaves", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const band = await makeProfile(account, "band", "The Testers");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  await page.addInitScript(
    (id) => localStorage.setItem("acting_profile", id),
    band.id,
  );
  await page.goto(`/@${ben.handle}`);
  await expect(page.getByRole("button", { name: "Ask to jam" })).toBeHidden();
  await page.getByRole("button", { name: "Invite to the band" }).click();
  await page.getByRole("button", { name: "Send the invite" }).click();
  await expect(visible(page, /has 30 days to answer/)).toBeVisible();
  await page.goto("/requests");
  await expect(visible(page, /is invited to join your band/)).toBeVisible();

  await other.page.goto("/requests");
  await expect(visible(other.page, /invites you to join/)).toBeVisible();
  await other.page.getByRole("button", { name: "Accept" }).click();
  await expect(visible(other.page, /Nobody asks you anything/)).toBeVisible();

  await page.goto(`/@${band.handle}`);
  await page.getByRole("button", { name: "Change Ben Test" }).click();
  await page.getByRole("button", { name: "Make admin" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Ben Test" });
  await expect(row.getByText("admin", { exact: true })).toBeVisible();

  // Ben may now act as the band, says what they play, and goes.
  await other.page.goto(`/@${band.handle}`);
  await other.page.getByRole("button", { name: "Change Ben Test" }).click();
  await expect(
    other.page.getByRole("button", { name: "Change Asha Test" }),
  ).toBeVisible();
  await other.page.getByLabel("Add to plays in this band").fill("tabl");
  await other.page.getByRole("option", { name: "Tabla" }).click();
  await other.page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(visible(other.page, /^Tabla · admin$/)).toBeVisible();
  await other.page.getByRole("button", { name: "Leave the band" }).click();
  await other.page.getByRole("button", { name: "Yes, leave" }).click();
  await expect(other.page.getByRole("button", { name: /^Change/ })).toHaveCount(
    0,
  );
  await expect(other.page.getByRole("link", { name: "Edit" })).toBeHidden();
});

test("the last admin stays admin until there is another one", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const band = await makeProfile(account, "band", "The Testers");
  await page.goto(`/@${band.handle}`);
  await page.getByRole("button", { name: "Change Asha Test" }).click();
  await page.getByRole("button", { name: "No longer admin" }).click();
  await expect(visible(page, /Somebody has to be admin/)).toBeVisible();
});

test("a musician asks to join, takes it back, and is listed as a former member", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  await makeProfile(other.account, "musician", "Ben Test");
  const band = await makeProfile(other.account, "band", "The Testers");
  await page.goto(`/@${band.handle}`);
  await page.getByRole("button", { name: "Ask to join" }).click();
  await page.getByRole("button", { name: "Send the request" }).click();
  await expect(visible(page, /has 30 days to answer/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Ask to join" }).click();
  await page.getByRole("button", { name: "Send the request" }).click();
  await expect(visible(page, /was asked already/)).toBeVisible();
  await page.goto("/requests");
  await page.getByRole("button", { name: "Take it back" }).click();
  await expect(visible(page, /is asked whether you can join/)).toBeHidden();

  await other.page.addInitScript(
    (id) => localStorage.setItem("acting_profile", id),
    band.id,
  );
  await other.page.goto(`/@${asha.handle}`);
  await other.page
    .getByRole("button", { name: "List as former member" })
    .click();
  await other.page.getByLabel("From").fill("2024-03-01");
  await other.page.getByLabel("Until").fill("2023-03-01");
  await other.page.getByRole("button", { name: "Ask them" }).click();
  await expect(visible(other.page, "That is before they joined")).toBeVisible();
  await other.page.getByLabel("Until").fill("2025-03-01");
  await other.page.getByRole("button", { name: "Ask them" }).click();
  await expect(
    visible(other.page, /is listed once they say yes/),
  ).toBeVisible();

  await page.reload();
  await expect(
    visible(page, /former member, 1 Mar 2024 to 1 Mar 2025/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(visible(page, /Nobody asks you anything/)).toBeVisible();
  await other.page.goto(`/@${band.handle}`);
  await expect(
    other.page.getByRole("link", { name: "Asha Test" }),
  ).toBeVisible();
});

test("a jam invite is accepted, and a declined one stays silent", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  await page.goto(`/@${ben.handle}`);
  await page.getByRole("button", { name: "Ask to jam" }).click();
  await page.getByLabel(/What do you have in mind/).fill("Slow blues");
  const send = page.getByRole("button", { name: "Ask them" });
  await eventually(async () => {
    // Opportunity hears of new profiles a moment later.
    await send.click({ timeout: 1000 });
    await expect(visible(page, /You get an alert when/)).toBeVisible({
      timeout: 1000,
    });
  });

  await other.page.goto("/requests");
  await expect(visible(other.page, "Slow blues")).toBeVisible();
  await other.page.getByRole("button", { name: "Decline" }).click();
  await expect(visible(other.page, /They are not told/)).toBeVisible();
  await page.goto("/requests");
  await expect(
    page.getByRole("button", { name: "Take it back" }),
  ).toBeVisible();
  await expect(visible(page, /declined/i)).toHaveCount(0);

  // The other way round works, and both see it.
  await ask(
    other.account,
    "POST",
    "/v1/jam-invites",
    { invitee_profile_id: asha.id, message: "Fast blues" },
    ben.id,
  );
  await page.reload();
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(visible(page, /It’s a jam!/)).toBeVisible();
  await other.page.reload();
  await expect(visible(other.page, /It’s a jam!/)).toBeVisible();
});
