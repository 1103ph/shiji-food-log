import type { Table } from "dexie";
import { db, FoodLogDatabase } from "./db";
import { findGoalForDate } from "../domain/goals";
import { clampQuantity, createFoodSnapshot, roundTo } from "../domain/nutrition";
import { isValidWeightKg, normalizeWeightKg } from "../domain/weight";
import type {
  BackupPayload,
  DailyEntry,
  Food,
  GoalVersion,
  MacroTargets,
  MealType,
  Profile,
  StreakEvent,
  WeightRecord,
} from "../domain/types";

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export interface ProfileInput {
  nickname: string;
  sex: Profile["sex"];
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  trainingFrequency: string;
  goalNote: string;
}

export type FoodInput = Omit<Food, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export class FoodLogRepository {
  constructor(private readonly database: FoodLogDatabase = db) {}

  async getProfile(): Promise<Profile | null> {
    return (await this.database.profile.get("me")) ?? null;
  }

  async saveProfile(input: ProfileInput): Promise<Profile> {
    const existing = await this.getProfile();
    const profile: Profile = {
      id: "me",
      ...input,
      updatedAt: nowIso(),
    };
    if (existing) {
      profile.updatedAt = existing.updatedAt === profile.updatedAt ? nowIso() : profile.updatedAt;
    }
    await this.database.profile.put(profile);
    return profile;
  }

  async getGoals(): Promise<GoalVersion[]> {
    return this.database.goals.orderBy("effectiveDate").toArray();
  }

  async getGoalForDate(date: string): Promise<GoalVersion | null> {
    return findGoalForDate(await this.getGoals(), date);
  }

  async saveGoalForDate(targets: MacroTargets, date: string): Promise<GoalVersion> {
    return this.database.transaction("rw", this.database.goals, async () => {
      const existing = await this.database.goals.where("effectiveDate").equals(date).first();
      const values = {
        protein: roundTo(targets.protein),
        carbs: roundTo(targets.carbs),
        fat: roundTo(targets.fat),
        calorieMode: targets.calorieMode,
        manualCalories:
          targets.calorieMode === "manual" ? roundTo(targets.manualCalories ?? 0) : null,
        effectiveDate: date,
      };

      if (existing?.id != null) {
        const updated: GoalVersion = {
          ...existing,
          ...values,
        };
        await this.database.goals.put(updated);
        return updated;
      }

      const created: GoalVersion = {
        ...values,
        createdAt: nowIso(),
      };
      const id = await this.database.goals.add(created);
      return { ...created, id };
    });
  }

  async getFoods(includeArchived = false): Promise<Food[]> {
    const foods = includeArchived
      ? await this.database.foods.toArray()
      : await this.database.foods.filter((food) => !food.archived).toArray();
    return foods.sort((left, right) => {
      if (left.favorite !== right.favorite) return left.favorite ? -1 : 1;
      return left.name.localeCompare(right.name, "zh-CN");
    });
  }

  async getFood(foodId: string): Promise<Food | null> {
    return (await this.database.foods.get(foodId)) ?? null;
  }

  async saveFood(input: FoodInput): Promise<Food> {
    const existing = input.id ? await this.database.foods.get(input.id) : null;
    const timestamp = nowIso();
    const food: Food = {
      ...input,
      id: input.id ?? createId(),
      protein: roundTo(input.protein),
      carbs: roundTo(input.carbs),
      fat: roundTo(input.fat),
      manualCalories:
        input.calorieMode === "manual" ? roundTo(input.manualCalories ?? 0) : null,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    await this.database.foods.put(food);
    return food;
  }

  async setFoodFavorite(foodId: string, favorite: boolean): Promise<void> {
    await this.database.foods.update(foodId, { favorite, updatedAt: nowIso() });
  }

  async setFoodArchived(foodId: string, archived: boolean): Promise<void> {
    await this.database.foods.update(foodId, { archived, updatedAt: nowIso() });
  }

  async getEntriesForDate(date: string): Promise<DailyEntry[]> {
    const entries = await this.database.entries.where("date").equals(date).toArray();
    return entries.sort((left, right) => {
      if (left.meal !== right.meal) return left.meal.localeCompare(right.meal);
      return left.createdAt.localeCompare(right.createdAt);
    });
  }

  async getEntriesBetween(start: string, end: string): Promise<DailyEntry[]> {
    return this.database.entries.where("date").between(start, end, true, true).toArray();
  }

  async getAllEntries(): Promise<DailyEntry[]> {
    return this.database.entries.toArray();
  }

  async addFoodToMeal(date: string, meal: MealType, foodId: string): Promise<DailyEntry> {
    return this.database.transaction("rw", this.database.foods, this.database.entries, async () => {
      const food = await this.database.foods.get(foodId);
      if (!food || food.archived) throw new Error("该食物不存在或已停用");

      const existing = await this.database.entries
        .where("[date+meal+foodId]")
        .equals([date, meal, foodId])
        .first();

      if (existing) {
        const updated: DailyEntry = {
          ...existing,
          quantity: clampQuantity(existing.quantity + 1),
          updatedAt: nowIso(),
        };
        await this.database.entries.put(updated);
        return updated;
      }

      const timestamp = nowIso();
      const entry: DailyEntry = {
        id: createId(),
        date,
        meal,
        foodId,
        quantity: 1,
        snapshot: createFoodSnapshot(food),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await this.database.entries.add(entry);
      return entry;
    });
  }

  async getStreakEvent(): Promise<StreakEvent | null> {
    return (await this.database.streakEvents.get("me")) ?? null;
  }

  async saveStreakEvent(name: string, startDate: string): Promise<StreakEvent> {
    const normalizedName = name.trim();
    if (!normalizedName) throw new Error("请填写事件名称");
    const existing = await this.getStreakEvent();
    const timestamp = nowIso();
    const event: StreakEvent = {
      id: "me",
      name: normalizedName.slice(0, 20),
      startDate,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    await this.database.streakEvents.put(event);
    return event;
  }

  async removeStreakEvent(): Promise<void> {
    await this.database.streakEvents.delete("me");
  }

  async getWeightRecords(): Promise<WeightRecord[]> {
    return this.database.weights.orderBy("date").toArray();
  }

  async getWeightRecord(date: string): Promise<WeightRecord | null> {
    return (await this.database.weights.get(date)) ?? null;
  }

  async getLatestWeightRecord(): Promise<WeightRecord | null> {
    return (await this.database.weights.orderBy("date").last()) ?? null;
  }

  async saveWeightRecord(date: string, weightKg: number): Promise<WeightRecord> {
    if (!isValidWeightKg(weightKg)) throw new Error("体重需在 20 到 400 kg 之间");
    return this.database.transaction("rw", this.database.weights, this.database.profile, async () => {
      const existing = await this.database.weights.get(date);
      const timestamp = nowIso();
      const record: WeightRecord = {
        date,
        weightKg: normalizeWeightKg(weightKg),
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };
      await this.database.weights.put(record);

      const latest = await this.database.weights.orderBy("date").last();
      if (latest?.date === date) {
        const profile = await this.database.profile.get("me");
        if (profile) {
          await this.database.profile.put({ ...profile, weightKg: record.weightKg, updatedAt: timestamp });
        }
      }
      return record;
    });
  }

  async removeWeightRecord(date: string): Promise<void> {
    return this.database.transaction("rw", this.database.weights, this.database.profile, async () => {
      const existing = await this.database.weights.get(date);
      if (!existing) return;
      await this.database.weights.delete(date);

      const latest = await this.database.weights.orderBy("date").last();
      if (!latest) return;
      const profile = await this.database.profile.get("me");
      if (profile) {
        await this.database.profile.put({ ...profile, weightKg: latest.weightKg, updatedAt: nowIso() });
      }
    });
  }

  async setMealFoodQuantity(
    date: string,
    meal: MealType,
    foodId: string,
    quantity: number,
  ): Promise<DailyEntry> {
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error("份数必须大于 0");
    return this.database.transaction("rw", this.database.foods, this.database.entries, async () => {
      const food = await this.database.foods.get(foodId);
      if (!food || food.archived) throw new Error("该食物不存在或已停用");

      const existing = await this.database.entries
        .where("[date+meal+foodId]")
        .equals([date, meal, foodId])
        .first();
      const normalizedQuantity = clampQuantity(quantity);
      const timestamp = nowIso();

      if (existing) {
        const updated: DailyEntry = {
          ...existing,
          quantity: normalizedQuantity,
          updatedAt: timestamp,
        };
        await this.database.entries.put(updated);
        return updated;
      }

      const entry: DailyEntry = {
        id: createId(),
        date,
        meal,
        foodId,
        quantity: normalizedQuantity,
        snapshot: createFoodSnapshot(food),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await this.database.entries.add(entry);
      return entry;
    });
  }
  async setEntryQuantity(entryId: string, quantity: number): Promise<DailyEntry> {
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error("份数必须大于 0");
    const entry = await this.database.entries.get(entryId);
    if (!entry) throw new Error("记录不存在");
    const updated = { ...entry, quantity: clampQuantity(quantity), updatedAt: nowIso() };
    await this.database.entries.put(updated);
    return updated;
  }

  async removeEntry(entryId: string): Promise<void> {
    await this.database.entries.delete(entryId);
  }

  async copyEntries(sourceDate: string, targetDate: string): Promise<number> {
    return this.database.transaction("rw", this.database.entries, async () => {
      const targetEntries = await this.database.entries.where("date").equals(targetDate).count();
      if (targetEntries > 0) throw new Error("目标日期已有记录，不能再复制");
      const sourceEntries = await this.database.entries.where("date").equals(sourceDate).toArray();
      if (sourceEntries.length === 0) return 0;

      const timestamp = nowIso();
      const copies: DailyEntry[] = sourceEntries.map((entry) => ({
        ...entry,
        id: createId(),
        date: targetDate,
        snapshot: { ...entry.snapshot },
        createdAt: timestamp,
        updatedAt: timestamp,
      }));
      await this.database.entries.bulkAdd(copies);
      return copies.length;
    });
  }

  async getEarliestEntryDate(): Promise<string | null> {
    const entries = await this.database.entries.orderBy("date").limit(1).toArray();
    return entries[0]?.date ?? null;
  }

  async exportBackup(): Promise<BackupPayload> {
    const [profile, goals, foods, entries, streakEvent, weights] = await Promise.all([
      this.getProfile(),
      this.getGoals(),
      this.database.foods.toArray(),
      this.getAllEntries(),
      this.getStreakEvent(),
      this.getWeightRecords(),
    ]);
    return {
      version: 2,
      exportedAt: nowIso(),
      profile,
      goals,
      foods,
      entries,
      streakEvent,
      weights,
    };
  }

  async importBackup(payload: BackupPayload): Promise<void> {
    if (payload.version !== 1 && payload.version !== 2) throw new Error("不支持的数据版本");
    if (
      !Array.isArray(payload.goals) ||
      !Array.isArray(payload.foods) ||
      !Array.isArray(payload.entries)
    ) {
      throw new Error("备份文件格式不完整");
    }
    if (payload.weights !== undefined && !Array.isArray(payload.weights)) {
      throw new Error("备份中的体重记录格式不正确");
    }
    const weights = payload.weights ?? [];

    await this.database.transaction(
      "rw",
      [
        this.database.profile,
        this.database.goals,
        this.database.foods,
        this.database.entries,
        this.database.streakEvents,
        this.database.weights,
      ],
      async () => {
        await Promise.all([
          this.database.profile.clear(),
          this.database.goals.clear(),
          this.database.foods.clear(),
          this.database.entries.clear(),
          this.database.streakEvents.clear(),
          this.database.weights.clear(),
        ]);
        if (payload.profile) await this.database.profile.put(payload.profile);
        if (payload.goals.length) await this.database.goals.bulkAdd(payload.goals);
        if (payload.foods.length) await this.database.foods.bulkAdd(payload.foods);
        if (payload.entries.length) await this.database.entries.bulkAdd(payload.entries);
        if (payload.streakEvent) await this.database.streakEvents.put(payload.streakEvent);
        if (weights.length) await this.database.weights.bulkAdd(weights);
      },
    );
  }

  async clearAllData(): Promise<void> {
    await this.database.transaction(
      "rw",
      [
        this.database.profile,
        this.database.goals,
        this.database.foods,
        this.database.entries,
        this.database.streakEvents,
        this.database.weights,
      ],
      async () => {
        await Promise.all([
          this.database.profile.clear(),
          this.database.goals.clear(),
          this.database.foods.clear(),
          this.database.entries.clear(),
          this.database.streakEvents.clear(),
          this.database.weights.clear(),
        ]);
      },
    );
  }

  get raw(): {
    profile: Table<Profile, string>;
    goals: Table<GoalVersion, number>;
    foods: Table<Food, string>;
    entries: Table<DailyEntry, string>;
    streakEvents: Table<StreakEvent, string>;
    weights: Table<WeightRecord, string>;
  } {
    return {
      profile: this.database.profile,
      goals: this.database.goals,
      foods: this.database.foods,
      entries: this.database.entries,
      streakEvents: this.database.streakEvents,
      weights: this.database.weights,
    };
  }
}

export const repository = new FoodLogRepository();