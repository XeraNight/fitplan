import { createRoutine, expect, expectEvents, finishWorkout, test } from "./fixtures.js";

test("US3: the chart and the record card show the finished workouts", async ({ page, api }) => {
  const legDay = await createRoutine(api, "Leg Day", { "Barbell Squat": 2 });
  await finishWorkout(api, legDay, [100, 90]);
  await finishWorkout(api, legDay, [110]);

  await page.goto("/progress");
  await expect(page.getByRole("button", { name: "Barbell Squat 110 kg" })).toBeVisible();
  const points = page
    .getByRole("img", { name: "Top weight in the last 2 workouts" })
    .locator("circle");
  await expect(points).toHaveCount(2);

  // a tap on the first point shows the numbers of the first workout: 100 × 8 + 90 × 8
  await points.first().tap();
  await expect(page.getByText("volume 1 520 kg")).toBeVisible();

  await page.getByRole("button", { name: "Volume" }).click();
  await expect(page.getByRole("img", { name: "Volume in the last 2 workouts" })).toBeVisible();
});

test("US3: a discarded workout does not change the record (defect D-10)", async ({ page, api }) => {
  const legDay = await createRoutine(api, "Leg Day", { "Barbell Squat": 2 });
  await finishWorkout(api, legDay, [100]);

  await page.goto("/routines");
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("textbox", { name: "Weight" }).fill("499");
  await page.getByRole("button", { name: "Log set 1" }).click();
  await expect(page.getByTitle("New personal record")).toBeVisible();
  await page.getByRole("button", { name: "Finish" }).click();
  await page.getByRole("button", { name: "Discard workout" }).click();
  await page.getByRole("button", { name: "Discard workout" }).click();
  await expect(page.getByRole("status")).toContainText("Workout discarded");

  // the next workout: 105 kg is a record again
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("textbox", { name: "Weight" }).fill("105");
  await page.getByRole("button", { name: "Log set 1" }).click();
  await expect(page.getByTitle("New personal record")).toBeVisible();
  await page.getByRole("button", { name: "Finish" }).click();
  await page.getByRole("button", { name: "Finish and save" }).click();
  await page.getByRole("link", { name: "Back" }).click();
  await page.getByRole("link", { name: "Progress" }).click();
  await expect(page.getByRole("button", { name: "Barbell Squat 105 kg" })).toBeVisible();

  await expectEvents(api, [
    "ROUTINE_CREATED",
    ...["SESSION_STARTED", "SET_LOGGED", "SESSION_FINISHED"],
    ...["SESSION_STARTED", "SET_LOGGED", "PR_ACHIEVED", "SESSION_DISCARDED"],
    ...["SESSION_STARTED", "SET_LOGGED", "PR_ACHIEVED", "SESSION_FINISHED"],
  ]);
});
