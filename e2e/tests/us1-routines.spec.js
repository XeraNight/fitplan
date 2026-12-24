import { expect, expectEvents, test } from "./fixtures.js";

const addExercise = async (page, name) => {
  await page.getByRole("button", { name: "+ Add exercise" }).click();
  await page.getByLabel("Search exercises").fill(name);
  await page.getByRole("button", { name: `Add ${name}` }).click();
};

test("US1: create, change and delete a routine", async ({ page, api }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Create routine" }).click();
  await page.getByLabel("Routine name").fill("Push Day");
  await addExercise(page, "Barbell Bench Press");
  await addExercise(page, "Overhead Press");
  await addExercise(page, "Triceps Pushdown");
  await expect(page.getByText("3 / 15")).toBeVisible();
  await page.getByRole("button", { name: "Save routine" }).click();
  await expect(page.getByRole("status")).toContainText('Routine "Push Day" created');
  await expect(page.getByText("3 exercises")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Routine name").fill("Push Day A");
  await page.getByRole("button", { name: "Remove Overhead Press" }).click();
  await page.getByRole("button", { name: "Save routine" }).click();
  await expect(page.getByRole("heading", { name: "Push Day A" })).toBeVisible();
  await expect(page.getByText("2 exercises")).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete Push Day A" }).click();
  await expect(page.getByText("No routines yet")).toBeVisible();

  await expectEvents(api, ["ROUTINE_CREATED", "ROUTINE_UPDATED", "ROUTINE_DELETED"]);
});

test("US1: unsaved changes are not lost without a question (defect D-2)", async ({ page }) => {
  await page.goto("/routines");
  await page.getByRole("button", { name: "Create routine" }).click();
  const name = page.getByLabel("Routine name");
  await name.fill("Leg Day");

  // the browser's Back button: the app asks
  await page.goBack();
  const question = page.getByRole("dialog", { name: "Leave without saving?" });
  await question.getByRole("button", { name: "Keep editing" }).click();
  await expect(name).toHaveValue("Leg Day");

  // a reload: the browser asks
  const browserQuestion = page.waitForEvent("dialog");
  await page.evaluate("setTimeout(() => location.reload())");
  await (await browserQuestion).dismiss();
  await expect(name).toHaveValue("Leg Day");

  await page.getByRole("link", { name: "Back" }).click();
  await question.getByRole("button", { name: "Leave" }).click();
  await expect(page.getByText("No routines yet")).toBeVisible();
});
