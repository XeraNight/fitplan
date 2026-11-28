import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import * as sessionsApi from "../api/sessionsApi.js";
import WorkoutPage from "./WorkoutPage.jsx";

vi.mock("../api/sessionsApi.js");

const bench = {
  exerciseId: "e1",
  exerciseName: "Barbell Squat",
  targetSets: 3,
  repMin: 6,
  repMax: 8,
};
const active = (sets = []) => ({
  _id: "s1",
  routineName: "Leg Day",
  startTime: new Date().toISOString(),
  plan: [bench],
  sets,
});

const renderWorkout = () =>
  render(
    <MemoryRouter initialEntries={["/workout"]}>
      <Routes>
        <Route path="/workout" element={<WorkoutPage />} />
        <Route path="/routines" element={<p>Routines page</p>} />
        <Route path="/history/:id" element={<p>Workout detail</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("WorkoutPage (US2)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("a logged set appears at once as saving…, then with the PR badge (Alex: 120 kg × 8)", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(
      active([{ _id: "x1", exerciseId: "e1", setNumber: 1, weightKg: 115, reps: 8, isPR: false }]),
    );
    let answer;
    sessionsApi.logSet.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderWorkout();

    await userEvent.click(await screen.findByRole("button", { name: "Weight plus 5" }));
    await userEvent.click(screen.getByRole("button", { name: "Log set 2" }));
    expect(screen.getByText("saving…")).toBeInTheDocument();
    expect(sessionsApi.logSet).toHaveBeenCalledWith("s1", {
      exerciseId: "e1",
      weightKg: 120,
      reps: 8,
    });

    answer({
      isPR: true,
      set: { _id: "x2", exerciseId: "e1", setNumber: 2, weightKg: 120, reps: 8, isPR: true },
    });
    expect(await screen.findByText("PR")).toBeInTheDocument();
    expect(screen.queryByText("saving…")).not.toBeInTheDocument();
  });

  it("Finish shows the summary and saves the workout", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(
      active([{ _id: "x1", exerciseId: "e1", setNumber: 1, weightKg: 100, reps: 8, isPR: true }]),
    );
    sessionsApi.finishSession.mockResolvedValue({ _id: "s1", status: "completed" });
    renderWorkout();

    await userEvent.click(await screen.findByRole("button", { name: "Finish" }));
    const dialog = screen.getByRole("dialog", { name: "Finish workout?" });
    expect(within(dialog).getByText("800 kg")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Finish and save" }));
    expect(await screen.findByText("Workout detail")).toBeInTheDocument();
    expect(sessionsApi.finishSession).toHaveBeenCalledWith("s1");
  });

  it("without an active workout the user goes back to the routines", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(null);
    renderWorkout();
    expect(await screen.findByText("Routines page")).toBeInTheDocument();
  });
});
