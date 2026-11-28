import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SetInput from "./SetInput.jsx";

const weight = () => screen.getByRole("group", { name: "Weight" }).querySelector("input");

describe("SetInput (R-2 in the app)", () => {
  it("steppers change the weight by 1 and 5 kg; Log set sends weight and reps", async () => {
    const onLog = vi.fn();
    render(<SetInput initialWeight={85} initialReps={6} setNumber={3} onLog={onLog} />);
    await userEvent.click(screen.getByRole("button", { name: "Weight plus 5" }));
    await userEvent.click(screen.getByRole("button", { name: "Weight minus 1" }));
    expect(weight()).toHaveValue("89");
    await userEvent.click(screen.getByRole("button", { name: "Log set 3" }));
    expect(onLog).toHaveBeenCalledWith(89, 6);
  });

  it("the weight cannot go to 0 kg", async () => {
    render(<SetInput initialWeight={3} initialReps={8} setNumber={1} onLog={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Weight minus 5" }));
    expect(weight()).toHaveValue("1");
    expect(screen.getByRole("button", { name: "Weight minus 1" })).toBeDisabled();
  });

  it("the weight cannot reach 500 kg", async () => {
    render(<SetInput initialWeight={497} initialReps={8} setNumber={1} onLog={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Weight plus 5" }));
    expect(weight()).toHaveValue("499");
    expect(screen.getByRole("button", { name: "Weight plus 1" })).toBeDisabled();
  });
});
