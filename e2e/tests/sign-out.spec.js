import { expect, test } from "./fixtures.js";

test("signing out ends the token, a copy of it stops working (defect D-3)", async ({
  page,
  api,
}) => {
  await page.goto("/routines");
  await page.getByRole("button", { name: "Account" }).click();
  const signOut = page.waitForResponse(
    (res) => res.url().endsWith("/auth/logout") && res.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");

  // the app does not wait for the answer of the server (§5.3), so the test has to
  await signOut;
  await expect(api("GET", "/routines")).rejects.toThrow("answered 401");
});
