import { afterEach, describe, expect, it } from "vitest";
import { FoodLogDatabase } from "./db";
import { FoodLogRepository } from "./repository";
import type { FoodInput } from "./repository";

const databases: FoodLogDatabase[] = [];

function createRepository() {
  const database = new FoodLogDatabase(`food-log-test-${crypto.randomUUID()}`);
  databases.push(database);
  return new FoodLogRepository(database);
}

const foodInput: FoodInput = {
  name: "鸡胸肉",
  unit: "100g",
  protein: 31,
  carbs: 0,
  fat: 3.6,
  calorieMode: "auto",
  manualCalories: null,
  note: "",
  category: "蛋白质",
  favorite: true,
  archived: false,
};

afterEach(async () => {
  await Promise.all(databases.splice(0).map((database) => database.delete()));
});

describe("FoodLogRepository", () => {
  it("persists profile and daily goal versions", async () => {
    const repository = createRepository();
    await repository.saveProfile({
      nickname: "测试用户",
      sex: "male",
      age: 25,
      heightCm: 180,
      weightKg: 75,
      trainingFrequency: "每周 3 次",
      goalNote: "增肌",
    });
    await repository.saveGoalForDate(
      { protein: 150, carbs: 200, fat: 60, calorieMode: "auto", manualCalories: null },
      "2026-10-01",
    );
    await repository.saveGoalForDate(
      { protein: 160, carbs: 210, fat: 65, calorieMode: "manual", manualCalories: 2200 },
      "2026-10-20",
    );

    expect((await repository.getProfile())?.nickname).toBe("测试用户");
    expect((await repository.getGoalForDate("2026-10-15"))?.protein).toBe(150);
    expect((await repository.getGoalForDate("2026-10-29"))?.protein).toBe(160);
  });

  it("adds a food as one serving and increments the same meal entry", async () => {
    const repository = createRepository();
    const food = await repository.saveFood(foodInput);

    const first = await repository.addFoodToMeal("2026-10-29", "breakfast", food.id);
    const second = await repository.addFoodToMeal("2026-10-29", "breakfast", food.id);

    expect(first.quantity).toBe(1);
    expect(second.quantity).toBe(2);
    expect(await repository.getEntriesForDate("2026-10-29")).toHaveLength(1);
  });

  it("allows the same food in different meals", async () => {
    const repository = createRepository();
    const food = await repository.saveFood(foodInput);
    await repository.addFoodToMeal("2026-10-29", "breakfast", food.id);
    await repository.addFoodToMeal("2026-10-29", "dinner", food.id);

    expect(await repository.getEntriesForDate("2026-10-29")).toHaveLength(2);
  });

  it("keeps a nutrition snapshot after a food is edited", async () => {
    const repository = createRepository();
    const food = await repository.saveFood(foodInput);
    const entry = await repository.addFoodToMeal("2026-10-29", "lunch", food.id);

    await repository.saveFood({ ...food, name: "去皮鸡胸肉", protein: 35 });
    const entries = await repository.getEntriesForDate("2026-10-29");

    expect(entry.snapshot.protein).toBe(31);
    expect(entries[0].snapshot.foodName).toBe("鸡胸肉");
  });

  it("copies a day only when the target has no entries", async () => {
    const repository = createRepository();
    const food = await repository.saveFood(foodInput);
    await repository.addFoodToMeal("2026-10-28", "breakfast", food.id);
    const copied = await repository.copyEntries("2026-10-28", "2026-10-29");

    expect(copied).toBe(1);
    expect(await repository.getEntriesForDate("2026-10-29")).toHaveLength(1);
    await expect(repository.copyEntries("2026-10-28", "2026-10-29")).rejects.toThrow(
      "目标日期已有记录",
    );
  });

  it("persists a custom streak event and includes it in backups", async () => {
    const repository = createRepository();
    await repository.saveStreakEvent("健身", "2026-09-30");
    expect((await repository.getStreakEvent())?.name).toBe("健身");

    const backup = await repository.exportBackup();
    expect(backup.streakEvent?.startDate).toBe("2026-09-30");

    await repository.clearAllData();
    await repository.importBackup(backup);
    expect((await repository.getStreakEvent())?.name).toBe("健身");
  });

  it("creates a meal entry with a chosen quantity and updates it in place", async () => {
    const repository = createRepository();
    const food = await repository.saveFood(foodInput);

    const created = await repository.setMealFoodQuantity("2026-10-29", "breakfast", food.id, 0.5);
    const updated = await repository.setMealFoodQuantity("2026-10-29", "breakfast", food.id, 1.5);

    expect(created.quantity).toBe(0.5);
    expect(updated.quantity).toBe(1.5);
    expect(await repository.getEntriesForDate("2026-10-29")).toHaveLength(1);
  });
  it("exports and restores all data", async () => {
    const repository = createRepository();
    await repository.saveProfile({
      nickname: "导出的用户",
      sex: "",
      age: null,
      heightCm: null,
      weightKg: null,
      trainingFrequency: "",
      goalNote: "",
    });
    const food = await repository.saveFood(foodInput);
    await repository.addFoodToMeal("2026-10-29", "dinner", food.id);
    await repository.saveWeightRecord("2026-10-29", 72.5);
    const backup = await repository.exportBackup();
    expect(backup.version).toBe(2);
    expect(backup.weights).toHaveLength(1);

    await repository.clearAllData();
    expect(await repository.getProfile()).toBeNull();
    await repository.importBackup(backup);

    expect((await repository.getProfile())?.nickname).toBe("导出的用户");
    expect(await repository.getFoods()).toHaveLength(1);
    expect(await repository.getEntriesForDate("2026-10-29")).toHaveLength(1);
    expect((await repository.getWeightRecord("2026-10-29"))?.weightKg).toBe(72.5);
  });

  it("keeps one weight record per day and syncs the profile with the latest weight", async () => {
    const repository = createRepository();
    await repository.saveProfile({
      nickname: "称重用户",
      sex: "",
      age: null,
      heightCm: null,
      weightKg: 75,
      trainingFrequency: "",
      goalNote: "",
    });

    await repository.saveWeightRecord("2026-12-01", 75.4);
    await repository.saveWeightRecord("2026-12-01", 75.6);
    expect(await repository.getWeightRecords()).toHaveLength(1);
    expect((await repository.getWeightRecord("2026-12-01"))?.weightKg).toBe(75.6);
    expect((await repository.getProfile())?.weightKg).toBe(75.6);

    await repository.saveWeightRecord("2026-11-30", 76);
    expect((await repository.getProfile())?.weightKg).toBe(75.6);

    await repository.saveWeightRecord("2026-12-02", 75.1);
    expect((await repository.getProfile())?.weightKg).toBe(75.1);
    expect((await repository.getLatestWeightRecord())?.date).toBe("2026-12-02");

    await repository.removeWeightRecord("2026-12-02");
    expect((await repository.getProfile())?.weightKg).toBe(75.6);
  });

  it("rejects out-of-range weight and imports version 1 backups without weight history", async () => {
    const repository = createRepository();
    await expect(repository.saveWeightRecord("2026-12-01", 10)).rejects.toThrow("20 到 400");
    await repository.saveWeightRecord("2026-12-01", 72);

    await repository.importBackup({
      version: 1,
      exportedAt: "2026-10-29T00:00:00.000Z",
      profile: null,
      goals: [],
      foods: [],
      entries: [],
    });

    expect(await repository.getWeightRecords()).toEqual([]);
  });
});