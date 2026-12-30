import { describe, expect, it } from "vitest";
import { formatDuration, formatMonth, formatPeriod } from "./dates";

describe("formatMonth / formatPeriod", () => {
  it("formats YYYY-MM as a short month", () => {
    expect(formatMonth("2025-08")).toBe("Aug 2025");
  });
  it("shows Present for an ongoing role", () => {
    expect(formatPeriod("2025-08")).toBe("Aug 2025 – Present");
    expect(formatPeriod("2024-02", "2024-06")).toBe("Feb 2024 – Jun 2024");
  });
});

describe("formatDuration", () => {
  const dec2026 = new Date(2026, 11, 30);
  it("counts both the first and last month, like LinkedIn", () => {
    expect(formatDuration("2024-02", "2024-06")).toBe("5 mos");
    expect(formatDuration("2025-01", "2025-06")).toBe("6 mos");
  });
  it("runs an ongoing role to the current month", () => {
    expect(formatDuration("2025-08", undefined, dec2026)).toBe("1 yr 5 mos");
  });
  it("handles whole years and singular units", () => {
    expect(formatDuration("2025-01", "2025-12")).toBe("1 yr");
    expect(formatDuration("2024-01", "2025-12")).toBe("2 yrs");
    expect(formatDuration("2025-03", "2025-03")).toBe("1 mo");
  });
});
