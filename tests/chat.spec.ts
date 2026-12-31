import type { Page } from "@playwright/test";
import { another, ask, expect, makeProfile, test, visible } from "./people";

const lines = (page: Page) => page.getByRole("log").filter({ visible: true });

async function say(page: Page, text: string) {
  await page.getByLabel("Your message").filter({ visible: true }).fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}

/** Two people in the same accepted conversation, each with it open. */
async function talking(page: Page, account: Parameters<typeof ask>[0]) {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  const first = (to: string) => ({
    to_profile_id: to,
    client_message_id: crypto.randomUUID(),
    body: "First",
  });
  const { conversation_id: id } = await ask<{ conversation_id: string }>(
    account,
    "POST",
    "/v1/messages",
    first(ben.id),
    asha.id,
  );
  await ask(
    other.account,
    "POST",
    "/v1/messages",
    { ...first(asha.id), body: "Second" },
    ben.id,
  );
  await page.goto(`/messages/${id}`);
  await other.page.goto(`/messages/${id}`);
  await expect(lines(page).getByText("Second")).toBeVisible();
  await expect(lines(other.page).getByText("Second")).toBeVisible();
  return { id, asha, ben, other };
}

test("a first message is a request, and answering it starts the conversation", async ({
  signedIn: page,
  account,
}, info) => {
  await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  await other.page.goto("/messages");
  await expect(visible(other.page, /^Nobody yet/)).toBeVisible();

  await page.goto(`/@${ben.handle}`);
  await page.getByRole("link", { name: "Message", exact: true }).click();
  await say(page, "Do you play on Friday?");
  await expect(page).toHaveURL(/\/messages\/[\w-]{36}$/);
  await expect(lines(page).getByText("Do you play on Friday?")).toBeVisible();
  await expect(visible(page, /You can write more once/)).toBeVisible();
  await expect(
    page.getByLabel("Your message").filter({ visible: true }),
  ).toHaveCount(0);

  // It arrives without loading anything again.
  await other.page.getByRole("button", { name: "Requests (1)" }).click();
  await other.page.getByRole("link", { name: /Asha Test/ }).click();
  await expect(
    visible(other.page, /writes to you for the first time/),
  ).toBeVisible();
  await say(other.page, "Yes!\nCome along");
  await expect(lines(page).getByText("Yes! Come along")).toBeVisible();
  await expect(
    visible(other.page, /writes to you for the first time/),
  ).toBeHidden();
  // Enter sends, but on a phone it begins a new line.
  const field = page.getByLabel("Your message").filter({ visible: true });
  await field.fill("Great");
  await field.press("Enter");
  if (info.project.name === "phone") {
    await expect(field).toHaveValue("Great\n");
    await page.getByRole("button", { name: "Send", exact: true }).click();
  }
  await expect(field).toHaveValue("");
  await expect(lines(other.page).getByText("Great")).toBeVisible();

  // From the page of the other one, it leads back to the same conversation.
  const address = page.url();
  await page.goto(`/messages/to/${ben.handle}`);
  await expect(page).toHaveURL(address);
});

test("a request that is declined is gone, and the other side does not learn of it", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  const body = {
    to_profile_id: ben.id,
    client_message_id: crypto.randomUUID(),
    body: "Hello",
  };
  const { conversation_id: id } = await ask<{ conversation_id: string }>(
    account,
    "POST",
    "/v1/messages",
    body,
    asha.id,
  );
  await other.page.goto(`/messages/${id}`);
  await other.page.getByRole("button", { name: "Decline" }).click();
  await expect(other.page).toHaveURL("/messages");
  await expect(
    other.page.getByRole("button", { name: "Requests", exact: true }),
  ).toBeVisible();
  await expect(
    other.page
      .getByRole("link", { name: /Asha Test/ })
      .filter({ visible: true }),
  ).toHaveCount(0);

  await page.goto(`/messages/${id}`);
  await expect(visible(page, /You can write more once/)).toBeVisible();
  await expect(visible(page, /declined/i)).toHaveCount(0);
});

test("messages written while the connection was lost arrive in order", async ({
  signedIn: page,
  account,
}) => {
  let drop: () => Promise<void> = async () => {};
  await page.routeWebSocket(/\/v1\/chat\/socket$/, (socket) => {
    socket.connectToServer();
    drop = () => socket.close({ code: 4403 });
  });
  const { other } = await talking(page, account);
  await page.context().setOffline(true);
  await drop();
  await say(other.page, "Three");
  await say(other.page, "Four");
  await expect(lines(other.page).getByText("Four")).toBeVisible();
  await expect(lines(page).getByText("Four")).toBeHidden();
  await page.context().setOffline(false);
  await expect(lines(page).getByText("Four")).toBeVisible({ timeout: 20_000 });
  await expect(lines(page).locator("p.whitespace-pre-line")).toHaveText([
    "First",
    "Second",
    "Three",
    "Four",
  ]);
  // Lists are loaded again when the network is back. Only a new connection brings this one.
  await say(other.page, "Five");
  await expect(lines(page).getByText("Five")).toBeVisible();
});

test("a message that could not be sent is kept, and sent only once", async ({
  signedIn: page,
  account,
}) => {
  await page.routeWebSocket(/\/v1\/chat\/socket$/, () => {}); // open, but never answers
  const { id, asha, other } = await talking(page, account);
  let isDown = true;
  await page.route("**/v1/messages", async (route) => {
    if (!isDown || route.request().method() !== "POST") return route.continue();
    await route.fetch(); // saved, but the answer is lost
    await route.abort();
  });
  await say(page, "Only once");
  await expect(
    page.getByRole("alert").filter({ hasText: "try again" }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(lines(other.page).getByText("Only once")).toBeVisible();
  isDown = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();
  await expect(lines(page).getByText("Sending …")).toBeHidden();
  await expect(lines(page).getByText("Only once")).toHaveCount(1);
  const saved = await ask<{ items: { body: string }[] }>(
    account,
    "GET",
    `/v1/conversations/${id}/messages`,
    undefined,
    asha.id,
  );
  expect(saved.items.map((one) => one.body)).toEqual([
    "First",
    "Second",
    "Only once",
  ]);
});

test("a deleted message goes on both sides, and unread ones are counted", async ({
  signedIn: page,
  account,
}) => {
  const { other } = await talking(page, account);
  await say(page, "Oh no");
  await expect(lines(other.page).getByText("Oh no")).toBeVisible();
  // Its own button is there once it is saved. Until then the last one is of an older message.
  const buttons = lines(page).getByRole("button", { name: /^Delete/ });
  await expect(buttons).toHaveCount(2);
  await buttons.last().click();
  await expect(lines(page).getByText("Message deleted")).toBeVisible();
  await expect(lines(other.page).getByText("Message deleted")).toBeVisible();
  await expect(lines(other.page).getByText("Oh no")).toBeHidden();

  await other.page.goto("/messages");
  await say(page, "Are you there?");
  const row = other.page
    .getByRole("link", { name: /Asha Test/ })
    .filter({ visible: true });
  await expect(row).toContainText("1 new");
  await expect(row).toContainText("Are you there?");
  await row.click();
  await expect(lines(other.page).getByText("Are you there?")).toBeVisible();
  await other.page.goto("/messages");
  await expect(row).toBeVisible();
  await expect(row).not.toContainText("new");
});

test("older messages are loaded above, without moving what is read", async ({
  signedIn: page,
  account,
}) => {
  test.setTimeout(90_000);
  const { asha, ben, other } = await talking(page, account);
  // 30 a minute are allowed for each person.
  for (let n = 1; n <= 29; n++) {
    for (const [who, from, to] of [
      [account, asha, ben],
      [other.account, ben, asha],
    ] as const) {
      const body = {
        to_profile_id: to.id,
        client_message_id: crypto.randomUUID(),
        body: `${from.display_name} ${n}`,
      };
      if (n < 29 || who === account)
        await ask(who, "POST", "/v1/messages", body, from.id);
    }
  }
  await page.reload();
  await expect(lines(page).getByText("Asha Test 29")).toBeInViewport();
  await expect(lines(page).getByText("First", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Show older messages" }).click();
  await expect(lines(page).getByText("First", { exact: true })).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Show older messages" }),
  ).toBeHidden();
  await expect(
    lines(page).getByText("First", { exact: true }),
  ).not.toBeInViewport();
});
