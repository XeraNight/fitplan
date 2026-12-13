import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ExercisePicker from "./ExercisePicker.jsx";

const legPress = {
  _id: "e1",
  name: "Leg Press",
  category: "Legs",
  primaryMuscle: "Quadriceps",
  equipment: "Machine",
};

vi.mock("../../hooks/useExercises.js", () => ({
  useExercises: () => ({ data: [legPress], error: null, loading: false, reload: vi.fn() }),
}));

describe("ExercisePicker", () => {
  it("every exercise row is a button named 'Add <exercise>'; a tap picks it (manual test D-15)", async () => {
    const onPick = vi.fn();
    render(<ExercisePicker onPick={onPick} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /^Add Leg Press/ }));
    expect(onPick).toHaveBeenCalledWith(legPress);
  });
});
