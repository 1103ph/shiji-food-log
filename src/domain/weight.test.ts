import {
  formatWeightKg,
  isValidWeightKg,
  latestWeightRecord,
  normalizeWeightKg,
  previousWeightRecord,
  weightChange,
} from "./weight";
import type { WeightRecord } from "./types";

const records: WeightRecord[] = [
  { date: "2026-12-01", weightKg: 76, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
  { date: "2026-12-03", weightKg: 75.4, createdAt: "2026-12-03T00:00:00.000Z", updatedAt: "2026-12-03T00:00:00.000Z" },
  { date: "2026-12-02", weightKg: 75.8, createdAt: "2026-12-02T00:00:00.000Z", updatedAt: "2026-12-02T00:00:00.000Z" },
];

describe("weight calculations", () => {
  it("validates and normalizes weight values", () => {
    expect(isValidWeightKg(20)).toBe(true);
    expect(isValidWeightKg(400)).toBe(true);
    expect(isValidWeightKg(19.9)).toBe(false);
    expect(isValidWeightKg(400.1)).toBe(false);
    expect(isValidWeightKg(Number.NaN)).toBe(false);
    expect(normalizeWeightKg(72.46)).toBe(72.5);
    expect(formatWeightKg(72.5)).toBe("72.5");
  });

  it("finds the latest and previous records", () => {
    expect(latestWeightRecord(records)?.date).toBe("2026-12-03");
    expect(latestWeightRecord([])).toBeNull();
    expect(previousWeightRecord(records, "2026-12-03")?.date).toBe("2026-12-02");
    expect(previousWeightRecord(records, "2026-12-01")).toBeNull();
  });

  it("calculates weight changes", () => {
    expect(weightChange(75.4, 76)).toBe(-0.6);
    expect(weightChange(75.4, null)).toBeNull();
  });
});
