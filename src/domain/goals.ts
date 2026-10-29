import { compareDateKeys } from "./date";
import { goalCalories } from "./nutrition";
import type { GoalVersion, MacroTargets, TrendMetric } from "./types";

export function findGoalForDate(goals: GoalVersion[], date: string): GoalVersion | null {
  const eligible = goals
    .filter((goal) => compareDateKeys(goal.effectiveDate, date) <= 0)
    .sort((left, right) => {
      const dateOrder = compareDateKeys(left.effectiveDate, right.effectiveDate);
      if (dateOrder !== 0) return dateOrder;
      return (left.id ?? 0) - (right.id ?? 0);
    });

  return eligible.at(-1) ?? null;
}

export function targetForMetric(goal: GoalVersion | null, metric: TrendMetric): number | null {
  if (!goal) return null;
  if (metric === "calories") return goalCalories(goal);
  return goal[metric];
}

export function targetSnapshot(goal: MacroTargets | null): MacroTargets | null {
  if (!goal) return null;
  return {
    protein: goal.protein,
    carbs: goal.carbs,
    fat: goal.fat,
    calorieMode: goal.calorieMode,
    manualCalories: goal.manualCalories,
  };
}