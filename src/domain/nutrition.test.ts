import {
  caloriesFromMacros,
  clampQuantity,
  progressPercent,
  resolveCalories,
  scaleSnapshot,
  sumEntries,
  targetRemaining,
} from "./nutrition";
import type { DailyEntry } from "./types";

const entry: DailyEntry = {
  id: "entry-1",
  date: "2026-10-29",
  meal: "breakfast",
  foodId: "food-1",
  quantity: 1.5,
  snapshot: {
    foodName: "鸡胸肉",
    unit: "100g",
    protein: 31,
    carbs: 0,
    fat: 3.6,
    calories: 156.4,
  },
  createdAt: "2026-10-29T00:00:00.000Z",
  updatedAt: "2026-10-29T00:00:00.000Z",
};

describe("nutrition calculations", () => {
  it("calculates calories using 4/4/9", () => {
    expect(caloriesFromMacros(30, 40, 10)).toBe(370);
  });

  it("keeps a manual calorie override", () => {
    expect(resolveCalories("manual", { protein: 30, carbs: 40, fat: 10 }, 388)).toBe(388);
    expect(resolveCalories("auto", { protein: 30, carbs: 40, fat: 10 }, 388)).toBe(370);
  });

  it("scales snapshots by quantity", () => {
    expect(scaleSnapshot(entry.snapshot, 1.5)).toEqual({
      protein: 46.5,
      carbs: 0,
      fat: 5.4,
      calories: 234.6,
    });
  });

  it("sums entries with decimal quantities", () => {
    expect(sumEntries([entry, { ...entry, id: "entry-2", quantity: 0.5 }])).toEqual({
      protein: 62,
      carbs: 0,
      fat: 7.2,
      calories: 312.8,
    });
  });

  it("handles zero targets without dividing by zero", () => {
    expect(progressPercent(100, 0)).toBeNull();
    expect(progressPercent(150, 200)).toBe(75);
    expect(targetRemaining(150, 200)).toBe(50);
  });

  it("clamps quantity to the supported range", () => {
    expect(clampQuantity(0.5)).toBe(0.5);
    expect(clampQuantity(0)).toBe(0.01);
    expect(clampQuantity(100)).toBe(99);
  });
});