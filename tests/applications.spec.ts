import type { Page } from "@playwright/test";
import { API } from "../src/config";
import { PDF } from "./pdf";
import {
  type Account,
  another,
  ask,
  eventually,
  expect,
  makeProfile,
  test,
  visible,
} from "./people";
import { CORS, pretendStorage } from "./red";

/** An audition of somebody else's band, or a jam. */
async function posted(page: Page, type: "audition" | "jam") {
  const other = await another(page);
  const ben = await makeProfile(other.account, "musician", "Ben Test");
  const author =
    type === "jam"
      ? ben
      : await makeProfile(other.account, "band", "The Testers");
  await other.page.addInitScript(
    (id) => localStorage.setItem("acting_profile", id),
    author.id,
  );
  const body = {
    client_request_id: crypto.randomUUID(),
    type,
    title: "Wanted: tabla",
    closes_at: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    share_to_feed: false,
  };
  const { id } = await eventually(() =>
    ask<{ id: string }>(
      other.account,
      "POST",
      "/v1/opportunities",
      body,
      author.id,
    ),
  );
  return { other, author, path: `/${type}s/${id}`, id };
}

/** Opportunity hears of a new musician a moment later. */
async function known(account: Account, id: string) {
  await eventually(() =>
    ask(account, "GET", "/v1/applications", undefined, id),
  );
}

test("a musician applies with links, and is chosen", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const { other, author, path } = await posted(page, "audition");
  await known(account, asha.id);
  await page.goto(path);
  await page.getByLabel("Your message").fill("I play since 2010");
  const link = page.getByLabel("Add a link");
  const add = page.getByRole("button", { name: "Add", exact: true });
  await link.fill("javascript:alert(1)");
  await add.click();
  await expect(visible(page, /Only links that begin with/)).toBeVisible();
  await link.fill("example.com/songs");
  await link.press("Enter");
  await link.fill("https://youtu.be/dQw4w9WgXcQ");
  await add.click();
  await expect(
    page.getByRole("list", { name: "Attached" }).getByRole("listitem"),
  ).toHaveCount(2);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page).toHaveURL(/\/applications\/[\w-]{36}$/);
  await expect(
    page.getByRole("status").filter({ hasText: "Waiting for an answer" }),
  ).toBeVisible();
  const outside = page.getByRole("link", { name: /example.com\/songs/ });
  await expect(outside).toHaveAttribute("rel", /noopener/);
  await expect(page.getByRole("button", { name: /Play/ })).toBeVisible();
  const address = page.url();

  await other.page.goto(path);
  await other.page.getByRole("link", { name: /Asha Test/ }).click();
  await expect(visible(other.page, "I play since 2010")).toBeVisible();
  await other.page.getByRole("button", { name: "Shortlist" }).click();
  await expect(visible(other.page, "On the shortlist")).toBeVisible();
  await page.reload();
  await expect(visible(page, "Waiting for an answer")).toBeVisible(); // not told
  await other.page.getByRole("button", { name: "Choose them" }).click();
  await expect(
    visible(other.page, /invite to your band is on its way/),
  ).toBeVisible();

  // The band's invite follows as an alert.
  await page.goto("/alerts");
  await page.getByRole("button", { name: /The Testers invites you/ }).click();
  await page.getByRole("button", { name: "Accept" }).click();
  await page.goto(`/@${author.handle}`);
  await expect(
    page.getByRole("main").getByRole("link", { name: "Asha Test" }),
  ).toBeVisible();
  await page.goto(address);
  await expect(visible(page, /^Chosen/)).toBeVisible();

  await page.goto(path);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(visible(page, /You have answered this before/)).toBeVisible();
});

test("a jam that is declined looks unanswered, and can be taken back", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const { other, path } = await posted(page, "jam");
  await known(account, asha.id);
  await page.goto(path);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(visible(page, "Waiting for an answer")).toBeVisible();
  await other.page.goto(path);
  await other.page.getByRole("link", { name: /Asha Test/ }).click();
  await other.page.getByRole("button", { name: "Decline" }).click();
  await expect(visible(other.page, "Declined")).toBeVisible();

  await page.goto("/requests");
  await page.getByRole("link", { name: /Wanted: tabla/ }).click();
  await expect(visible(page, "Waiting for an answer")).toBeVisible();
  await page.getByRole("button", { name: "Take it back" }).click();
  await page.getByRole("button", { name: "Yes, take it back" }).click();
  await expect(visible(page, "Taken back")).toBeVisible();
});

test("visitors sign in first, and bands can't apply", async ({
  signedIn: page,
  account,
  browser,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const band = await makeProfile(account, "band", "Another Band");
  await page.addInitScript(
    (id) => localStorage.setItem("acting_profile", id),
    band.id,
  );
  const { path } = await posted(page, "audition");
  await page.goto(path);
  await expect(visible(page, /Only musicians can answer/)).toBeVisible();
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(path);
  await visitor.getByRole("button", { name: "Apply" }).click();
  await expect(visitor).toHaveURL(/\/sign-in\?return_to=/);
});

test("a PDF that fails its check can't be sent along", async ({
  signedIn: page,
  account,
}) => {
  const asha = await makeProfile(account, "musician", "Asha Test");
  const { path } = await posted(page, "audition");
  await known(account, asha.id);
  const upload_id = "0198a0a0-0000-7000-8000-000000000001";
  let status = "checking";
  await page.route(`${API}/v1/pdf-uploads`, (route) =>
    route.fulfill({
      status: 201,
      headers: CORS,
      json: {
        upload_id,
        upload_url: "https://test.r2.cloudflarestorage.com/file",
        headers: { "Content-Type": "application/pdf" },
        expires_at: "2099-01-01T00:00:00Z",
      },
    }),
  );
  await page.route(`${API}/v1/pdf-uploads/**`, (route) =>
    route.fulfill({
      status: 200,
      headers: CORS,
      json: { id: upload_id, file_name: "x", status },
    }),
  );
  const sent = await pretendStorage(page, [200]);
  await page.goto(path);
  const file = page.getByLabel("Add a PDF");
  await file.setInputFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: Buffer.from("x"),
  });
  await expect(visible(page, "Only PDF files.")).toBeVisible();
  await page.getByRole("button", { name: "Remove me.png" }).click();
  await file.setInputFiles(PDF);
  await expect(visible(page, "Sending and checking …")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send", exact: true }),
  ).toHaveAttribute("aria-disabled", "true");
  status = "rejected";
  await expect(visible(page, "It can’t be read as a PDF.")).toBeVisible();
  expect(sent).toHaveLength(1);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page).toHaveURL(/\/applications\//);
  await expect(
    page.getByRole("list", { name: "Attached" }).filter({ visible: true }),
  ).toHaveCount(0);
});

test("a PDF is checked, and only the two sides can download it", async ({
  signedIn: page,
  account,
}, info) => {
  test.skip(
    Boolean(process.env.CI) || info.project.name === "phone",
    "needs a storage key",
  );
  const asha = await makeProfile(account, "musician", "Asha Test");
  const { other, path } = await posted(page, "audition");
  await known(account, asha.id);
  await page.goto(path);
  await page.getByLabel("Add a PDF").setInputFiles(PDF);
  await expect(visible(page, "Sending and checking …")).toBeHidden({
    timeout: 30_000,
  });
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page).toHaveURL(/\/applications\//);
  await other.page.goto(page.url());
  const download = other.page.waitForEvent("download");
  await other.page.getByRole("button", { name: "Download songs.pdf" }).click();
  expect((await download).suggestedFilename()).toBe("songs.pdf");
  await expect(other.page).toHaveURL(/\/applications\//);

  const third = await another(page);
  await makeProfile(third.account, "musician", "Cara Test");
  await third.page.goto(page.url());
  await expect(third.page.getByRole("heading", { level: 1 })).toHaveText(
    "Wrong venue",
  );
});
