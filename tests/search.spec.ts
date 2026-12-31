import { randomInt } from "node:crypto";
import { API } from "../src/config";
import { ask, expect, makeProfile, newHandle, test, visible } from "./people";
import { CORS } from "./red";

test("somebody new is found, and no address ever says what was searched", async ({
  signedIn: page,
  account,
}) => {
  const word = `zq${randomInt(2 ** 40).toString(36)}`;
  const me = await makeProfile(account, "musician", `Asha ${word}`, {
    city: "Pune",
  });
  await expect
    .poll(
      async () => {
        const found = await ask<{ items: { id: string }[] }>(
          account,
          "GET",
          `/v1/search?q=${word}`,
          undefined,
          me.id,
        );
        return found.items.some((one) => one.id === me.id);
      },
      { timeout: 20_000, intervals: [2000] },
    )
    .toBe(true);

  const asked: string[] = [];
  page.on("request", (one) => {
    if (one.url().startsWith("http://localhost:3000")) asked.push(one.url());
  });
  await page.goto("/search");
  const box = page.getByLabel("What are you looking for?");
  await box.fill(word);
  await box.press("Enter");
  const result = page.getByRole("article").filter({ hasText: `Asha ${word}` });
  await expect(result).toBeVisible();
  await expect(box).toBeFocused();

  await page.getByRole("radio", { name: "Bands" }).check({ force: true });
  await expect(page).toHaveURL(/kind=band/);
  await expect(result).toBeHidden();
  await expect(page.getByRole("radio", { name: "Bands" })).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("radio", { name: "Everything" })).toBeChecked();
  await expect(result).toBeVisible();

  await page.getByText("Only from a place").click();
  await page.getByLabel("City").fill("Berlin");
  await page.getByLabel("City").press("Enter");
  await expect(visible(page, /Nothing fits/)).toBeVisible();
  await expect(page.getByLabel("City")).toBeHidden(); // the results are not below it
  await page.getByText("Only from a place").click();
  await page.getByRole("button", { name: "Remove these" }).click();
  await result.getByRole("link", { name: `Asha ${word}` }).click();
  await expect(page).toHaveURL(`/@${me.handle}`);

  // Back to the results, and a link to them works for others.
  await page.goBack();
  await expect(result).toBeVisible();
  await page.reload();
  await expect(result).toBeVisible();
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.filter((one) => one.includes(word))).toEqual([]);
});

test("too many searches, and a search by words alone, are explained", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  let isBusy = true;
  await page.route(`${API}/v1/search?**`, (route) =>
    route.fulfill({
      headers: CORS,
      status: isBusy ? 429 : 200,
      json: isBusy
        ? { code: "rate_limited", message: "x" }
        : {
            items: [],
            next_cursor: null,
            mode: "keyword",
            understood: {
              kinds: ["band"],
              instruments: [],
              genres: [],
              city: "Noida",
              country: "IN",
            },
          },
    }),
  );
  await page.goto("/search#q=bands+in+noida");
  await expect(visible(page, /Those were many searches/)).toBeVisible();
  isBusy = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    visible(page, /Understood: Bands, Noida, India\./),
  ).toBeVisible();
  await expect(visible(page, /Only the words were compared/)).toBeVisible();
});

test("a handle that is taken by nobody finds nothing", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "venue", "Test Hall", {
    venue: { address: "1 Road", lat: 1, lng: 1 },
  });
  await page.goto("/concerts/new");
  await page.getByLabel(/^Bands/).fill(`@${newHandle()}`);
  await page.getByRole("button", { name: "Find" }).click();
  await expect(visible(page, "Nothing found.")).toBeVisible();
});
