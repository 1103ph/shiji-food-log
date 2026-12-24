import Dexie, { type Table } from "dexie";
import type { DailyEntry, Food, GoalVersion, Profile, StreakEvent, WeightRecord } from "../domain/types";

export class FoodLogDatabase extends Dexie {
  profile!: Table<Profile, string>;
  goals!: Table<GoalVersion, number>;
  foods!: Table<Food, string>;
  entries!: Table<DailyEntry, string>;
  streakEvents!: Table<StreakEvent, string>;
  weights!: Table<WeightRecord, string>;

  constructor(name = "food-log") {
    super(name);
    this.version(1).stores({
      profile: "id",
      goals: "++id, effectiveDate",
      foods: "id, name, favorite, archived",
      entries: "id, date, meal, [date+meal], &[date+meal+foodId], foodId",
    });
    this.version(2).stores({
      profile: "id",
      goals: "++id, effectiveDate",
      foods: "id, name, favorite, archived",
      entries: "id, date, meal, [date+meal], &[date+meal+foodId], foodId",
      streakEvents: "id",
    });
    this.version(3).stores({
      profile: "id",
      goals: "++id, effectiveDate",
      foods: "id, name, favorite, archived",
      entries: "id, date, meal, [date+meal], &[date+meal+foodId], foodId",
      streakEvents: "id",
      weights: "date",
    });
  }
}

export const db = new FoodLogDatabase();