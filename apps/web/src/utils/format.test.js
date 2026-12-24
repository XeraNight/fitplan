import { describe, expect, it } from "vitest";
import {
  formatClock,
  formatDate,
  formatDay,
  formatDuration,
  formatKg,
  formatRest,
  formatWeek,
} from "./format.js";

describe("format", () => {
  it("formatDuration", () => {
    expect(formatDuration(58 * 60)).toBe("58 min");
    expect(formatDuration(64 * 60)).toBe("1 h 04 min");
  });

  it("formatRest", () => {
    expect(formatRest(90)).toBe("1:30");
    expect(formatRest(150)).toBe("2:30");
    expect(formatRest(0)).toBe("0:00");
  });

  it("formatKg", () => {
    expect(formatKg(6240)).toBe("6 240 kg");
    expect(formatKg(85)).toBe("85 kg");
  });

  it("formatDate", () => {
    expect(formatDate("2026-11-02T07:12:00")).toBe("Mon 2 Nov");
  });

  it("formatDay", () => {
    expect(formatDay("2026-11-02T07:12:00")).toBe("2 Nov");
  });

  it("formatClock", () => {
    expect(formatClock(23 * 60 + 41)).toBe("00:23:41");
    expect(formatClock(3725)).toBe("01:02:05");
  });

  it("formatWeek groups by week, starting on Monday", () => {
    const now = new Date(2026, 10, 25); // Wed 25 Nov
    expect(formatWeek(new Date(2026, 10, 23), now)).toBe("This week");
    expect(formatWeek(new Date(2026, 10, 22), now)).toBe("Last week");
    expect(formatWeek(new Date(2026, 10, 12), now)).toBe("Week of 9 Nov");
  });
});
