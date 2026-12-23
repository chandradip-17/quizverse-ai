import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { site } from "./key";

const fill = async (page: Page, values: Record<string, string>) => {
  for (const [label, value] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(value);
};

test("sign up, sign out, sign in on another device and change the password", async ({ page, browser }) => {
  const email = `${randomUUID()}@example.test`;
  const [first, second] = [randomUUID(), randomUUID()];

  await page.goto("/register");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await fill(page, { "Display name": "Asha", Email: email, Password: first });
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("Asha").first()).toBeVisible();

  const cookie = (await page.context().cookies()).find((c) => c.name === "qv_login")!;
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });

  const other = await (await browser.newContext({ baseURL: site() })).newPage();
  await other.goto("/login");
  await fill(other, { Email: email, Password: "not the password" });
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other.getByText("That email and password don't match an account.")).toBeVisible();
  await fill(other, { Email: email.toUpperCase(), Password: first });
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other).toHaveURL(/dashboard/);

  await page.goto("/settings");
  await page.getByRole("link", { name: "Change password" }).click();
  await fill(page, { "Current password": "wrong", "New password": second });
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("Your current password is not right.")).toBeVisible();
  await fill(page, { "Current password": first, "New password": second });
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/settings/);

  // The other device is signed out, and only the new password works there.
  await other.goto("/dashboard");
  await expect(other).toHaveURL(/login/);
  await fill(other, { Email: email, Password: second });
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other).toHaveURL(/dashboard/);

  // The same email cannot sign up twice.
  const third = await (await browser.newContext({ baseURL: site() })).newPage();
  await third.goto("/register");
  await fill(third, { "Display name": "Copy", Email: email, Password: first });
  await third.getByRole("button", { name: "Create account" }).click();
  await expect(third.getByText("That email already has an account.")).toBeVisible();
});

test("refuses a sign-up sent from another site", async ({ request }) => {
  const body = { displayName: "Mallory", email: `${randomUUID()}@example.test`, password: randomUUID() };
  const res = await request.post("/api/auth/register", { data: body, headers: { Origin: "https://evil.example" } });
  expect(res.status()).toBe(403);
  const status = await (await request.get("/api/status")).json();
  expect(status.data).toEqual({ ai: false, accounts: true, realtime: "poll" });
});
