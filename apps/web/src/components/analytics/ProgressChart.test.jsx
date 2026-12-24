import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import ProgressChart from "./ProgressChart.jsx";

const point = (day, topWeightKg, tonnageKg, isPR = false) => ({
  sessionId: `s${day}`,
  date: `2026-11-${String(day).padStart(2, "0")}T07:00:00`,
  topWeightKg,
  tonnageKg,
  isPR,
});
const points = [point(2, 100, 2400), point(9, 110, 2200, true), point(16, 90, 2700)];

const renderChart = (props = {}) => {
  const { container } = render(<ProgressChart points={points} metric="topWeightKg" {...props} />);
  const circles = [...container.querySelectorAll("circle")].map((c) => ({
    x: Number(c.getAttribute("cx")),
    y: Number(c.getAttribute("cy")),
    r: Number(c.getAttribute("r")),
  }));
  return { circles, chart: screen.queryByRole("img") };
};

describe("ProgressChart (US3)", () => {
  // jsdom has no layout: the chart is as wide as its viewBox, so 1 px = 1 unit
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, width: 340 });
  });

  it("one point per workout; a workout with a record has a bigger point", () => {
    expect(renderChart().circles.map((c) => c.r)).toEqual([4, 6, 4]);
  });

  it("equal steps from left to right, a heavier weight is higher", () => {
    const [first, second, third] = renderChart().circles;
    expect(second.x - first.x).toBeCloseTo(third.x - second.x);
    expect(second.y).toBeLessThan(first.y); // 110 kg above 100 kg (y grows downwards)
    expect(first.y).toBeLessThan(third.y); // 100 kg above 90 kg
  });

  it("volume: the line follows the volume and has no record points (R-4 is about weight)", () => {
    const { circles } = renderChart({ metric: "tonnageKg" });
    expect(circles.map((c) => c.r)).toEqual([4, 4, 4]);
    expect(circles[2].y).toBeLessThan(circles[0].y); // 2 700 kg above 2 400 kg
    expect(screen.getByText(/top weight 90 kg/)).toBeInTheDocument();
  });

  it("shows the newest workout first; a tap shows the nearest one", () => {
    const { chart, circles } = renderChart();
    expect(screen.getByText(/Mon 16 Nov · volume 2 700 kg/)).toBeInTheDocument();
    // jsdom's own pointer event has no position, a mouse event of the same name has one
    const tap = { bubbles: true, clientX: circles[1].x + 20 };
    fireEvent(chart, new MouseEvent("pointerdown", tap));
    const detail = screen.getByText(/Mon 9 Nov · volume 2 200 kg/).closest("p");
    expect(detail).toHaveTextContent("110 kg PR");
  });

  it("the same numbers are in a table for screen readers", () => {
    renderChart();
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows.map((row) => row.textContent)).toEqual([
      "DateTop weightVolumePersonal record",
      "Mon 2 Nov100 kg2 400 kgno",
      "Mon 9 Nov110 kg2 200 kgyes",
      "Mon 16 Nov90 kg2 700 kgno",
    ]);
  });

  it("the same weight in every workout: a flat line in the middle, no error", () => {
    const { circles } = renderChart({ points: [point(2, 80, 640), point(9, 80, 720)] });
    expect(circles[0].y).toBe(circles[1].y);
    expect(circles[0].y).toBeGreaterThan(50);
    expect(circles[0].y).toBeLessThan(130);
  });

  it("one workout is not a line: its numbers and an explanation instead of the chart", () => {
    const { chart } = renderChart({ points: [point(2, 100, 2400)] });
    expect(chart).not.toBeInTheDocument();
    expect(screen.getByText("100 kg")).toBeInTheDocument();
    expect(screen.getByText(/after two finished workouts/)).toBeInTheDocument();
  });
});
