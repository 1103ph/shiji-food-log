export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type CalorieMode = "auto" | "manual";

export type Sex = "male" | "female" | "other" | "";

export const MEALS: ReadonlyArray<{ id: MealType; label: string }> = [
  { id: "breakfast", label: "早餐" },
  { id: "lunch", label: "午餐" },
  { id: "dinner", label: "晚餐" },
  { id: "snack", label: "加餐" },
];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
  snack: "加餐",
};

export interface Profile {
  id: "me";
  nickname: string;
  sex: Sex;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  trainingFrequency: string;
  goalNote: string;
  updatedAt: string;
}

export interface MacroTargets {
  protein: number;
  carbs: number;
  fat: number;
  calorieMode: CalorieMode;
  manualCalories: number | null;
}

export interface GoalVersion extends MacroTargets {
  id?: number;
  effectiveDate: string;
  createdAt: string;
}

export interface Food {
  id: string;
  name: string;
  unit: string;
  protein: number;
  carbs: number;
  fat: number;
  calorieMode: CalorieMode;
  manualCalories: number | null;
  note: string;
  category: string;
  favorite: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NutritionSnapshot {
  foodName: string;
  unit: string;
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

export interface NutritionTotals {
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

export interface DailyEntry {
  id: string;
  date: string;
  meal: MealType;
  foodId: string;
  quantity: number;
  snapshot: NutritionSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface StreakEvent {
  id: "me";
  name: string;
  startDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeightRecord {
  date: string;
  weightKg: number;
  createdAt: string;
  updatedAt: string;
}

export type TrendMetric = "calories" | "protein" | "carbs" | "fat";

export interface HistoryDaySummary {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  entryCount: number;
}

export interface BackupPayload {
  version: 1 | 2;
  exportedAt: string;
  profile: Profile | null;
  goals: GoalVersion[];
  foods: Food[];
  entries: DailyEntry[];
  streakEvent?: StreakEvent | null;
  weights?: WeightRecord[];
}