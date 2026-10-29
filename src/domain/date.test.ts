import { addDays, inclusiveDaysSince, todayKey } from "./date";

describe("date helpers", () => {
  it("adds days across month boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
  });

  it("counts the start date as day one", () => {
    expect(inclusiveDaysSince("2026-10-29", "2026-10-29")).toBe(1);
    expect(inclusiveDaysSince("2026-10-01", "2026-10-30")).toBe(30);
    expect(inclusiveDaysSince(todayKey(), addDays(todayKey(), 1))).toBe(2);
  });

  it("returns zero for a future start date", () => {
    expect(inclusiveDaysSince("2026-10-30", "2026-10-29")).toBe(0);
  });
});