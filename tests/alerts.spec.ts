import {
  another,
  ask,
  eventually,
  expect,
  makeProfile,
  test,
  visible,
} from "./people";

/** Each of them is the first to write to somebody: that needs nothing but two profiles. */
async function write(
  from: { account: Parameters<typeof ask>[0] },
  acting: string,
  to: string,
) {
  const body = {
    to_profile_id: to,
    client_message_id: crypto.randomUUID(),
    body: "Hello there",
  };
  await eventually(() =>
    ask(from.account, "POST", "/v1/messages", body, acting),
  );
}

test("an alert arrives while the page is open, and leads to what it is about", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const band = await makeProfile(account, "band", "The Testers");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  await page.goto("/alerts");
  await expect(visible(page, /^Nothing yet/)).toBeVisible();
  const link = page
    .getByRole("navigation")
    .getByRole("link", { name: /^Alerts/ });
  await expect(link).toHaveText("Alerts");

  const request = { kind: "join_request", target_profile_id: band.id };
  await ask(other.account, "POST", "/v1/membership-requests", request, ben.id);
  await expect(link).toHaveText("Alerts1 new");
  const row = page.getByRole("button", {
    name: /Ben Test asks to join your band/,
  });
  await expect(row).toContainText("for The Testers");
  await expect(row).toContainText("New");
  await row.click();

  // Only the band can answer, so from now on the person acts as the band.
  await expect(page).toHaveURL("/requests");
  await expect(visible(page, "To and from The Testers.")).toBeVisible();
  await expect(visible(page, /asks to join your band/)).toBeVisible();
  await expect(link).toHaveText("Alerts");
});

test("all alerts can be marked as read at once, and unknown ones are left out", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  const band = await makeProfile(other.account, "band", "The Testers");
  await write(other, ben.id, asha.id);
  await write(other, band.id, asha.id);
  await page.route("**/v1/notifications?*", async (route) => {
    const answer = await route.fetch();
    const body = await answer.json();
    if (body.items[0]) {
      const seq = body.items[0].seq + 1000;
      body.items.push({ ...body.items[0], seq, type: "from_the_future" });
    }
    await route.fulfill({ response: answer, json: body });
  });
  await page.goto("/alerts");
  await expect(
    page.getByRole("button", { name: /would like to write to you/ }),
  ).toHaveCount(2);
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(
    page.getByRole("button", { name: "Mark all as read" }),
  ).toBeHidden();
  await expect(
    page.getByRole("navigation").getByRole("link", { name: /^Alerts/ }),
  ).toHaveText("Alerts");
  await expect(
    page.getByRole("button", { name: /would like to write to you/ }),
  ).toHaveCount(2);
});

test("a stream that was refused is opened again", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  let asked = 0;
  await page.route("**/v1/live", (route) =>
    ++asked === 1 ? route.fulfill({ status: 401 }) : route.continue(),
  );
  await page.goto("/alerts");
  await expect.poll(() => asked).toBeGreaterThan(1);
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  await write(other, ben.id, asha.id);
  await expect(
    // Not by name: Notification may hear of so new a profile a moment later.
    page.getByRole("button", { name: /would like to write to you/ }),
  ).toBeVisible();
});
