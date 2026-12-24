import { createRoutine, expect, finishWorkout, test } from "./fixtures.js";

test("US4: a finished workout is in the history with all its sets", async ({ page, api }) => {
  const pullDay = await createRoutine(api, "Pull Day", { Deadlift: 2, "Barbell Row": 1 });
  await finishWorkout(api, pullDay, [120, 130]);

  await page.goto("/routines");
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { name: "This week" })).toBeVisible();
  const workout = page.getByRole("link", { name: /Pull Day/ });
  await expect(workout).toContainText("2 000 kg"); // 120 × 8 + 130 × 8
  await expect(workout).toContainText("1 PR");

  await workout.click();
  await expect(page.getByRole("heading", { name: "Deadlift" })).toBeVisible();
  await expect(page.getByText("120 kg × 8")).toBeVisible();
  await expect(page.getByText("130 kg × 8")).toBeVisible();
  // an exercise without a set is not listed
  await expect(page.getByRole("heading", { name: "Barbell Row" })).toBeHidden();
});
