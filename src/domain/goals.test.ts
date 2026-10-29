import { findGoalForDate, targetForMetric } from "./goals";
import type { GoalVersion } from "./types";

const goals: GoalVersion[] = [
  {
    id: 1,
    effectiveDate: "2026-10-01",
    protein: 140,
    carbs: 180,
    fat: 60,
    calorieMode: "auto",
    manualCalories: null,
    createdAt: "2026-10-01T00:00:00.000Z",
  },
  {
    id: 2,
    effectiveDate: "2026-10-20",
    protein: 160,
    carbs: 200,
    fat: 65,
    calorieMode: "manual",
    manualCalories: 2100,
    createdAt: "2026-10-20T00:00:00.000Z",
  },
];

describe("goal versions", () => {
  it("uses the latest goal effective on a date", () => {
    expect(findGoalForDate(goals, "2026-10-10")?.protein).toBe(140);
    expect(findGoalForDate(goals, "2026-10-29")?.protein).toBe(160);
  });

  it("returns null before the first goal", () => {
    expect(findGoalForDate(goals, "2026-09-30")).toBeNull();
  });

  it("returns calorie override for calorie metrics", () => {
    expect(targetForMetric(goals[1], "calories")).toBe(2100);
    expect(targetForMetric(goals[1], "protein")).toBe(160);
  });
});