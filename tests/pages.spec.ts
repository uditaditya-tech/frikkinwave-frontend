import { expect, makeProfile, test } from "./people";

test("no page is wider than the screen, whatever the name", async ({
  signedIn: page,
  account,
}) => {
  const made = await makeProfile(
    account,
    "musician",
    "Wolfeschlegelsteinhausenbergerdorff ".repeat(2).trim(),
  );
  await makeProfile(account, "band", "W".repeat(80));
  for (const path of [
    "/you",
    "/new",
    `/you/${made.id}`,
    `/@${made.handle}`,
    "/",
    "/create",
    "/search",
    "/jams/new",
    "/nothing-here",
    "/sign-in",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const over = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(over, path).toBe(0);
  }
});

test("the menu opens under its button, inside the screen", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  await page.goto("/you");
  const button = page.getByRole("banner").getByRole("button").first();
  await button.click();
  const menu = await page.locator("#switcher").boundingBox();
  const under = await button.boundingBox();
  if (!menu || !under) throw new Error("nothing is shown");
  expect(
    Math.abs(menu.x + menu.width - under.x - under.width),
  ).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("#switcher")).toBeHidden();
});

test("pages say what they may load, and cannot be put inside another site", async ({
  page,
}) => {
  const broken: string[] = [];
  page.on("console", (line) => {
    if (line.type() === "error") broken.push(line.text());
  });
  const answer = await page.goto("/");
  expect(answer?.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(broken).toEqual([]);
});
