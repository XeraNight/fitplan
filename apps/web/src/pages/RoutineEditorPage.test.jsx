import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Route, RouterProvider, Routes } from "react-router-dom";
import * as routinesApi from "../api/routinesApi.js";
import RoutineEditorPage from "./RoutineEditorPage.jsx";

vi.mock("../api/routinesApi.js");
vi.mock("../context/AuthContext.jsx", () => ({ useAuth: () => ({ user: null, logout: vi.fn() }) }));

const bench = {
  exerciseId: "e1",
  exerciseName: "Barbell Bench Press",
  targetSets: 3,
  repMin: 8,
  repMax: 12,
  restSeconds: 90,
};
const pushDay = { _id: "r1", name: "Push Day", exercises: [bench] };

const app = (
  <Routes>
    <Route path="/routines" element={<p>list of routines</p>} />
    <Route path="/routines/:id/edit" element={<RoutineEditorPage />} />
  </Routes>
);

// Manual test D-2: leaving the editor threw the changes away without a word.
describe("leaving the editor with unsaved changes", () => {
  let router;
  const name = () => screen.getByLabelText("Routine name");
  const question = () => screen.queryByRole("dialog", { name: "Leave without saving?" });
  const click = (label) => userEvent.click(screen.getByRole("button", { name: label }));
  const goBack = () => userEvent.click(screen.getByRole("link", { name: "Back" }));
  // true = the browser would show its own question
  const reloadIsGuarded = () =>
    !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

  beforeEach(async () => {
    vi.resetAllMocks();
    routinesApi.listRoutines.mockResolvedValue([pushDay]);
    routinesApi.getRoutine.mockResolvedValue(pushDay);
    router = createMemoryRouter([{ path: "*", element: app }], {
      initialEntries: ["/routines", "/routines/r1/edit"],
    });
    render(<RouterProvider router={router} />);
    await screen.findByLabelText("Routine name");
  });

  it("asks first; Keep editing keeps the text", async () => {
    await userEvent.type(name(), " 2");
    await goBack();
    expect(question()).toBeInTheDocument();
    await click("Keep editing");
    expect(question()).not.toBeInTheDocument();
    expect(name()).toHaveValue("Push Day 2");
  });

  it("Leave leaves without saving", async () => {
    await click("Sets plus 1");
    await goBack();
    await click("Leave");
    expect(await screen.findByText("list of routines")).toBeInTheDocument();
    expect(routinesApi.updateRoutine).not.toHaveBeenCalled();
  });

  it("the browser's Back button is asked too", async () => {
    await click("Remove Barbell Bench Press");
    await act(() => router.navigate(-1));
    expect(question()).toBeInTheDocument();
  });

  it("nothing is asked when nothing changed, or when the change was taken back", async () => {
    await click("Sets plus 1");
    await click("Sets minus 1");
    await goBack();
    expect(await screen.findByText("list of routines")).toBeInTheDocument();
  });

  it("nothing is asked after a save; a failed save still guards the changes", async () => {
    await userEvent.type(name(), " 2");
    routinesApi.updateRoutine.mockRejectedValueOnce(new Error("offline"));
    await click("Save routine");
    await goBack();
    await click("Keep editing");

    routinesApi.updateRoutine.mockResolvedValue({ ...pushDay, name: "Push Day 2" });
    await click("Save routine");
    expect(await screen.findByText("list of routines")).toBeInTheDocument();
    expect(question()).not.toBeInTheDocument();
  });

  it("the browser asks on a reload only while something is changed", async () => {
    expect(reloadIsGuarded()).toBe(false);
    await userEvent.type(name(), " 2");
    expect(reloadIsGuarded()).toBe(true);
    await userEvent.type(name(), "{Backspace}{Backspace}");
    expect(reloadIsGuarded()).toBe(false);
  });
});
