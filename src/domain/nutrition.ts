import type {
  CalorieMode,
  DailyEntry,
  Food,
  MacroTargets,
  MealType,
  NutritionSnapshot,
  NutritionTotals,
} from "./types";

export function roundTo(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function caloriesFromMacros(protein: number, carbs: number, fat: number): number {
  return roundTo(Math.max(0, protein) * 4 + Math.max(0, carbs) * 4 + Math.max(0, fat) * 9);
}

export function resolveCalories(
  mode: CalorieMode,
  macros: Pick<MacroTargets, "protein" | "carbs" | "fat">,
  manualCalories: number | null,
): number {
  if (mode === "manual") return roundTo(Math.max(0, manualCalories ?? 0));
  return caloriesFromMacros(macros.protein, macros.carbs, macros.fat);
}

export function foodCalories(food: Food): number {
  return resolveCalories(food.calorieMode, food, food.manualCalories);
}

export function goalCalories(goal: MacroTargets): number {
  return resolveCalories(goal.calorieMode, goal, goal.manualCalories);
}

export function createFoodSnapshot(food: Food): NutritionSnapshot {
  return {
    foodName: food.name,
    unit: food.unit,
    protein: roundTo(food.protein),
    carbs: roundTo(food.carbs),
    fat: roundTo(food.fat),
    calories: foodCalories(food),
  };
}

export function scaleSnapshot(snapshot: NutritionSnapshot, quantity: number): NutritionTotals {
  const factor = Math.max(0, quantity);
  return {
    protein: roundTo(snapshot.protein * factor),
    carbs: roundTo(snapshot.carbs * factor),
    fat: roundTo(snapshot.fat * factor),
    calories: roundTo(snapshot.calories * factor),
  };
}

export function sumEntries(entries: DailyEntry[]): NutritionTotals {
  const totals = entries.reduce<NutritionTotals>(
    (total, entry) => {
      const scaled = scaleSnapshot(entry.snapshot, entry.quantity);
      total.protein += scaled.protein;
      total.carbs += scaled.carbs;
      total.fat += scaled.fat;
      total.calories += scaled.calories;
      return total;
    },
    { protein: 0, carbs: 0, fat: 0, calories: 0 },
  );

  return {
    protein: roundTo(totals.protein),
    carbs: roundTo(totals.carbs),
    fat: roundTo(totals.fat),
    calories: roundTo(totals.calories),
  };
}

export function filterEntriesByMeal(entries: DailyEntry[], meal: MealType): DailyEntry[] {
  return entries.filter((entry) => entry.meal === meal);
}

export function progressPercent(consumed: number, target: number): number | null {
  if (target <= 0) return null;
  return roundTo((consumed / target) * 100);
}

export function targetRemaining(consumed: number, target: number): number {
  return roundTo(target - consumed);
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(99, Math.max(0.01, roundTo(value, 2)));
}
export function formatNutrient(value: number, digits = 1): string {
  const rounded = roundTo(value, digits);
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
}