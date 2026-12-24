import { expect, test } from "./fixtures.js";

test("signing out ends the token, a copy of it stops working (defect D-3)", async ({
  page,
  api,
}) => {
  await page.goto("/routines");
  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");

  await expect(api("GET", "/routines")).rejects.toThrow("answered 401");
});
