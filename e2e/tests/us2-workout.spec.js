import { setTimeout as sleep } from "node:timers/promises";
import { createRoutine, expect, expectEvents, test } from "./fixtures.js";

test("US2: log a workout and see a new record", async ({ page, api }) => {
  await createRoutine(api, "Push Day", { "Barbell Bench Press": 2, "Overhead Press": 1 });
  await page.goto("/routines");
  await page.getByRole("button", { name: "Start workout" }).click();

  // the first set of an exercise is the baseline, not a record (R-4)
  await page.getByRole("textbox", { name: "Weight" }).fill("100");
  await page.getByRole("button", { name: "Log set 1" }).click();
  await expect(page.getByText("100 kg × 8")).toBeVisible();
  await expect(page.getByLabel("saved")).toBeVisible();
  await expect(page.getByTitle("New personal record")).toBeHidden();

  // the workout is on the server: a reload does not lose it
  await page.reload();
  await expect(page.getByText("100 kg × 8")).toBeVisible();

  // the next set starts from the previous one; 5 kg more is a record
  await page.getByRole("button", { name: "Weight plus 5" }).click();
  await page.getByRole("button", { name: "Log set 2" }).click();

  // the planned sets are done, so the next exercise opens by itself
  await expect(
    page.getByRole("button", { name: /Barbell Bench Press.*2 \/ 2 sets/ }),
  ).toBeVisible();

  // the last set is on a slow network and Finish is tapped at once: it waits for the set (§8.7)
  await page.route("**/sets", async (route) => {
    await sleep(1000);
    await route.continue();
  });
  await page.getByRole("textbox", { name: "Weight" }).fill("50");
  await page.getByRole("button", { name: "Log set 1" }).click();
  await page.getByRole("button", { name: "Finish workout" }).click();
  await page.getByRole("button", { name: "Finish and save" }).click();
  await expect(page.getByRole("status")).toContainText("Workout saved");
  await expect(page.getByText("105 kg × 8")).toBeVisible();
  await expect(page.getByText("50 kg × 8")).toBeVisible();
  await expect(page.getByTitle("New personal record")).toHaveCount(1);

  await expectEvents(api, [
    "ROUTINE_CREATED",
    "SESSION_STARTED",
    ...["SET_LOGGED", "SET_LOGGED", "SET_LOGGED"],
    "PR_ACHIEVED",
    "SESSION_FINISHED",
  ]);
});
