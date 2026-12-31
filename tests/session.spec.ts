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
  await page.goto("/nothing-here");
  // Until this page has asked for everything. Otherwise it renews too, and is left meanwhile.
  await expect(page.getByRole("banner").getByRole("button")).toBeVisible();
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
