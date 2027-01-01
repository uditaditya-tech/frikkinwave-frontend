import { API } from "../src/config";
import { expect, makeProfile, test } from "./people";

test("a visitor is sent to sign in, and back to the page afterwards", async ({
  page,
}) => {
  await page.goto("/new");
  await expect(page).toHaveURL("/sign-in?return_to=%2Fnew");
  await expect(
    page.getByRole("link", { name: "Continue with Google" }),
  ).toHaveAttribute("href", `${API}/v1/auth/google/start?return_to=%2Fnew`);
});

for (const elsewhere of [
  "https://evil.example",
  "//evil.example",
  "/\\evil.example",
]) {
  test(`signing in never leads to ${elsewhere}`, async ({ page }) => {
    await page.goto(`/sign-in?return_to=${encodeURIComponent(elsewhere)}`);
    await expect(
      page.getByRole("link", { name: "Continue with Google" }),
    ).toHaveAttribute("href", `${API}/v1/auth/google/start?return_to=%2F`);
  });
}

test("a failed sign-in says why", async ({ page }) => {
  await page.goto("/sign-in?error=cancelled");
  await expect(
    page.getByRole("alert").filter({ hasText: "You closed Google" }),
  ).toBeVisible();
});

test("the switcher changes who you act as, in every tab, and is remembered", async ({
  signedIn: page,
  account,
  context,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  await makeProfile(account, "band", "Monsoon Test");
  await page.goto("/you");
  const other = await context.newPage();
  await other.goto("/you");
  const button = page.getByRole("banner").getByRole("button").first();
  await expect(button).toContainText("Asha Test"); // the musician comes first

  await button.click();
  await page
    .getByRole("list", { name: "Act as" })
    .getByRole("button", { name: /Monsoon Test/ })
    .click();
  await expect(button).toContainText("Monsoon Test");
  await expect(
    other.getByRole("banner").getByRole("button").first(),
  ).toContainText("Monsoon Test");
  await page.reload();
  await expect(button).toContainText("Monsoon Test");
});

test("signing out ends the session and shows nothing of it", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  await page.goto("/you");
  await expect(page.getByRole("heading", { name: "Asha Test" })).toBeVisible();
  // The test accounts have no refresh token, by which "sign out" finds the session.
  await page.getByRole("button", { name: "Sign out everywhere" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByText("Asha Test")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
});

test("the session is renewed before it ends, once for all tabs", async ({
  signedIn: page,
  account,
  context,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  let renewals = 0;
  await context.route(`${API}/v1/auth/refresh`, async (route) => {
    renewals += 1;
    expect(route.request().headers()["x-csrf-token"]).toBe(account.csrf_token);
    await new Promise((done) => setTimeout(done, 500)); // both tabs ask meanwhile
    await route.fulfill({
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "http://localhost:3000",
        "Access-Control-Allow-Credentials": "true",
      },
    });
  });
  await page.goto("/icon.svg"); // of the same site, but asks the API for nothing
  await page.evaluate(() =>
    localStorage.setItem(
      "session_renewed_at",
      String(Date.now() - 14 * 60_000),
    ),
  );
  const other = await context.newPage();
  await Promise.all([page.goto("/you"), other.goto("/you")]);
  await expect(page.getByText("@example.invalid")).toBeVisible();
  await expect(other.getByText("@example.invalid")).toBeVisible();
  expect(renewals).toBe(1);
});

test("a session that is over leads to sign-in", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  await page.goto("/you");
  await expect(page.getByRole("heading", { name: "Asha Test" })).toBeVisible();
  // Really over: without a refresh token, Auth refuses and clears the cookies.
  await page.evaluate(() => localStorage.setItem("session_renewed_at", "1"));
  await page.context().clearCookies({ name: "access_token" });
  await page.getByRole("link", { name: "Edit Asha Test" }).click();
  await expect(page).toHaveURL(/\/sign-in\?return_to=/);
});

test("when the API is down, the page says so and can try again", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  await page.route(`${API}/v1/me/profiles`, (route) =>
    route.fulfill({ status: 400, body: "no" }),
  );
  await page.goto("/you");
  await expect(
    page.getByRole("alert").filter({ hasText: "can’t be reached" }),
  ).toBeVisible();
  await page.unroute(`${API}/v1/me/profiles`);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Asha Test" })).toBeVisible();
});

test("when the servers are off, every page says so and opens by itself later", async ({
  page,
}) => {
  await page.route(`${API}/**`, (route) => route.abort());
  await page.goto("/");
  const dark = page.getByRole("heading", { name: "The stage is dark" });
  await expect(dark).toBeVisible();
  // A new visitor still learns what this is, but is not sent to a sign-in that is not there.
  await expect(
    page.getByRole("heading", { name: "Your next band is looking for you" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Google/ })).toBeHidden();

  await page.goto("/sign-in");
  await expect(dark).toBeVisible();
  await expect(page.getByRole("link", { name: /Google/ })).toBeHidden();
  const again = page.getByRole("button", { name: "Look again" });
  await again.click();
  await expect(page.getByRole("button", { name: "Looking …" })).toBeHidden();
  await expect(again).toBeVisible();

  await page.unroute(`${API}/**`);
  await again.click();
  await expect(page.getByRole("link", { name: /Google/ })).toBeVisible();
  await expect(dark).toBeHidden();
});

test("somebody who signs in can read first what is stored", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "What we store" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy" }),
  ).toBeVisible();
});

test("everybody can read about privacy while the servers are off", async ({
  page,
}) => {
  const title = page.getByRole("heading", { level: 1, name: "Privacy" });
  await page.route(`${API}/**`, (route) => route.abort());
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "The stage is dark" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "The stage is dark" }),
  ).toBeHidden();
});

test("when the servers go away, what somebody is writing stays", async ({
  signedIn: page,
  account,
}) => {
  const { id } = await makeProfile(account, "musician", "Asha Test");
  await page.goto(`/you/${id}`);
  const name = page.getByLabel("Your name");
  await name.fill("The Long Way Home");
  await page.route(`${API}/**`, (route) => route.abort());
  await page.getByRole("button", { name: /save/i }).first().click();
  await expect(
    page.getByRole("alert").filter({ hasText: "nothing can be saved" }),
  ).toBeVisible();
  await expect(name).toHaveValue("The Long Way Home");
  await page.unroute(`${API}/**`);
  await page.getByRole("button", { name: "Look again" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "nothing can be saved" }),
  ).toBeHidden();
  await expect(name).toHaveValue("The Long Way Home");
});
