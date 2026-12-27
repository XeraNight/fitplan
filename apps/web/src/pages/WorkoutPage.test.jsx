import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ApiError } from "../api/ApiError.js";
import * as sessionsApi from "../api/sessionsApi.js";
import WorkoutPage from "./WorkoutPage.jsx";

vi.mock("../api/sessionsApi.js");
vi.mock("../context/AuthContext.jsx", () => ({ useAuth: () => ({ user: null, logout: vi.fn() }) }));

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

  it("Finish waits for a set that is still being saved, so the last set is not lost", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(active());
    sessionsApi.finishSession.mockResolvedValue({ _id: "s1", status: "completed" });
    let answer;
    sessionsApi.logSet.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderWorkout();

    await userEvent.click(await screen.findByRole("button", { name: "Log set 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Finish" }));
    const dialog = screen.getByRole("dialog", { name: "Finish workout?" });
    // the first set of the workout is on its way: it is not an empty workout, but not ready either
    expect(within(dialog).queryByText(/No sets logged yet/)).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Loading" })).toBeDisabled();

    answer({
      isPR: false,
      set: { _id: "x1", exerciseId: "e1", setNumber: 1, weightKg: 100, reps: 8, isPR: false },
    });
    const save = await within(dialog).findByRole("button", { name: "Finish and save" });
    expect(within(dialog).getByText("800 kg")).toBeInTheDocument();
    expect(sessionsApi.finishSession).not.toHaveBeenCalled();
    await userEvent.click(save);
    expect(await screen.findByText("Workout detail")).toBeInTheDocument();
  });

  it("a set that was not saved closes the Finish dialog and shows the error at its exercise", async () => {
    const press = { ...bench, exerciseId: "e2", exerciseName: "Overhead Press", targetSets: 1 };
    sessionsApi.getActiveSession.mockResolvedValue({ ...active(), plan: [bench, press] });
    let fail;
    sessionsApi.logSet.mockReturnValue(new Promise((resolve, reject) => (fail = reject)));
    renderWorkout();

    await userEvent.click(await screen.findByRole("button", { name: /Overhead Press/ }));
    await userEvent.click(screen.getByRole("button", { name: "Log set 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(screen.getByRole("dialog", { name: "Finish workout?" })).toBeInTheDocument();

    fail(new ApiError(0, "NETWORK_ERROR"));
    expect(await screen.findByText(/No connection to the server/)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Overhead Press/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: "Log set 1" })).toBeInTheDocument();
    expect(sessionsApi.finishSession).not.toHaveBeenCalled();
  });

  it("a workout without sets is not saved: the dialog offers only Keep training and Discard (D-12)", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(active());
    sessionsApi.discardSession.mockResolvedValue({ _id: "s1", status: "discarded" });
    renderWorkout();

    await userEvent.click(await screen.findByRole("button", { name: "Finish" }));
    const dialog = screen.getByRole("dialog", { name: "Finish workout?" });
    expect(
      within(dialog).queryByRole("button", { name: "Finish and save" }),
    ).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Keep training" })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Discard workout" }));
    expect(await screen.findByText("Routines page")).toBeInTheDocument();
    expect(sessionsApi.discardSession).toHaveBeenCalledWith("s1");
    expect(sessionsApi.finishSession).not.toHaveBeenCalled();
  });

  it("the routine's number of sets is the limit: then the input disappears and Finish is offered", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(
      active(
        [1, 2].map((n) => ({
          _id: `x${n}`,
          exerciseId: "e1",
          setNumber: n,
          weightKg: 100,
          reps: 8,
        })),
      ),
    );
    sessionsApi.logSet.mockResolvedValue({
      isPR: false,
      set: { _id: "x3", exerciseId: "e1", setNumber: 3, weightKg: 100, reps: 8, isPR: false },
    });
    renderWorkout();

    await userEvent.click(await screen.findByRole("button", { name: "Log set 3" }));
    expect(await screen.findByText("All planned sets are logged.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Log set/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Barbell Squat/ }));
    expect(screen.getByText("All 3 sets done")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Log set/ })).not.toBeInTheDocument();
  });

  it("without an active workout the Workout tab shows the way to the routines", async () => {
    sessionsApi.getActiveSession.mockResolvedValue(null);
    renderWorkout();
    expect(await screen.findByText("No workout in progress")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Choose a routine" }));
    expect(await screen.findByText("Routines page")).toBeInTheDocument();
  });
});
