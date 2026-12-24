import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { FoodLogDatabase } from "./db";

const databaseNames: string[] = [];

afterEach(async () => {
  await Promise.all(databaseNames.splice(0).map((name) => Dexie.delete(name)));
});

describe("FoodLogDatabase migration", () => {
  it("upgrades a version 2 database without losing existing records", async () => {
    const name = `food-log-migration-${crypto.randomUUID()}`;
    databaseNames.push(name);
    const legacy = new Dexie(name);
    legacy.version(2).stores({
      profile: "id",
      goals: "++id, effectiveDate",
      foods: "id, name, favorite, archived",
      entries: "id, date, meal, [date+meal], &[date+meal+foodId], foodId",
      streakEvents: "id",
    });
    await legacy.open();
    await legacy.table("profile").put({
      id: "me",
      nickname: "旧数据用户",
      sex: "male",
      age: 25,
      heightCm: 180,
      weightKg: 75,
      trainingFrequency: "每周 3 次",
      goalNote: "增肌",
      updatedAt: "2026-10-29T00:00:00.000Z",
    });
    await legacy.table("goals").add({
      protein: 150,
      carbs: 200,
      fat: 60,
      calorieMode: "auto",
      manualCalories: null,
      effectiveDate: "2026-10-29",
      createdAt: "2026-10-29T00:00:00.000Z",
    });
    await legacy.table("foods").put({
      id: "food-1",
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
      createdAt: "2026-10-29T00:00:00.000Z",
      updatedAt: "2026-10-29T00:00:00.000Z",
    });
    await legacy.table("entries").put({
      id: "entry-1",
      date: "2026-10-29",
      meal: "breakfast",
      foodId: "food-1",
      quantity: 1.5,
      snapshot: { foodName: "鸡胸肉", unit: "100g", protein: 31, carbs: 0, fat: 3.6, calories: 156.4 },
      createdAt: "2026-10-29T00:00:00.000Z",
      updatedAt: "2026-10-29T00:00:00.000Z",
    });
    await legacy.table("streakEvents").put({
      id: "me",
      name: "健身",
      startDate: "2026-10-01",
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-10-01T00:00:00.000Z",
    });
    legacy.close();

    const upgraded = new FoodLogDatabase(name);
    await upgraded.open();

    expect((await upgraded.profile.get("me"))?.nickname).toBe("旧数据用户");
    expect((await upgraded.profile.get("me"))?.weightKg).toBe(75);
    expect(await upgraded.goals.count()).toBe(1);
    expect((await upgraded.foods.get("food-1"))?.name).toBe("鸡胸肉");
    expect((await upgraded.entries.get("entry-1"))?.quantity).toBe(1.5);
    expect((await upgraded.streakEvents.get("me"))?.name).toBe("健身");
    expect(await upgraded.weights.count()).toBe(0);

    await upgraded.weights.put({
      date: "2026-12-24",
      weightKg: 72.5,
      createdAt: "2026-12-24T00:00:00.000Z",
      updatedAt: "2026-12-24T00:00:00.000Z",
    });
    expect((await upgraded.weights.get("2026-12-24"))?.weightKg).toBe(72.5);
    upgraded.close();
  });
});
