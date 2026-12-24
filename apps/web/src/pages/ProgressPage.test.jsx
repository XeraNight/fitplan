import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import * as progressApi from "../api/progressApi.js";
import ProgressPage from "./ProgressPage.jsx";

vi.mock("../api/progressApi.js");
vi.mock("../context/AuthContext.jsx", () => ({ useAuth: () => ({ user: null, logout: vi.fn() }) }));

const record = (exerciseId, exerciseName, maxWeightKg, maxWeightAt) => ({
  exerciseId,
  exerciseName,
  maxWeightKg,
  maxWeightAt,
});
const records = [
  record("bench", "Barbell Bench Press", 85, "2026-11-02T07:12:00.000Z"),
  record("squat", "Barbell Squat", 120, "2026-11-20T07:12:00.000Z"), // the newest record
];
const point = (day, topWeightKg) => ({
  sessionId: `s${day}`,
  date: `2026-11-${day}T07:00:00.000Z`,
  topWeightKg,
  tonnageKg: topWeightKg * 10,
  isPR: false,
});
const series = {
  bench: { points: [point(12, 80), point(16, 85)] },
  squat: { points: [point(13, 115), point(20, 120)] },
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/progress"]}>
      <Routes>
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/routines" element={<p>Routines page</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("ProgressPage (US3)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.scrollTo = vi.fn();
    progressApi.listPRs.mockResolvedValue(records);
    progressApi.getExerciseProgress.mockImplementation(async (id) => series[id]);
  });

  it("opens with the exercise of the newest record", async () => {
    renderPage();
    expect(await screen.findByRole("img")).toHaveAccessibleName(
      "Top weight in the last 2 workouts",
    );
    expect(screen.getByRole("combobox")).toHaveValue("squat");
    expect(progressApi.getExerciseProgress).toHaveBeenCalledWith("squat");
    expect(screen.getByRole("button", { name: /Barbell Bench Press 85 kg 2 Nov/ })).toBeVisible();
  });

  it("another exercise: from the list or with a tap on its card", async () => {
    renderPage();
    await screen.findByRole("img");
    await userEvent.selectOptions(screen.getByRole("combobox"), "bench");
    expect(await screen.findByText("Mon 16 Nov · volume 850 kg")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Barbell Squat/ }));
    expect(await screen.findByText("Fri 20 Nov · volume 1 200 kg")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue("squat");
    expect(window.scrollTo).toHaveBeenCalled(); // back up to the chart
  });

  it("the switch shows the volume instead of the weight", async () => {
    renderPage();
    await screen.findByRole("img");
    await userEvent.click(screen.getByRole("button", { name: "Volume" }));
    expect(screen.getByRole("img")).toHaveAccessibleName("Volume in the last 2 workouts");
  });

  it("no records yet: an explanation and a way to the routines, no chart request", async () => {
    progressApi.listPRs.mockResolvedValue([]);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Choose a routine" }));
    expect(screen.getByText("Routines page")).toBeInTheDocument();
    expect(progressApi.getExerciseProgress).not.toHaveBeenCalled();
  });

  it("an error offers to try again", async () => {
    progressApi.listPRs.mockRejectedValueOnce(new Error("offline"));
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("img")).toBeInTheDocument();
  });
});
