import { buildTrendSeries, resolveRangeStart, summarizeEntriesByDate } from "./history";
import type { DailyEntry } from "./types";

function createEntry(date: string, calories: number, id: string): DailyEntry {
  return {
    id,
    date,
    meal: "lunch",
    foodId: "food-1",
    quantity: 1,
    snapshot: {
      foodName: "测试食物",
      unit: "份",
      protein: 10,
      carbs: 20,
      fat: 5,
      calories,
    },
    createdAt: `${date}T00:00:00.000Z`,
    updatedAt: `${date}T00:00:00.000Z`,
  };
}

describe("history summaries", () => {
  it("groups entries by date and sorts newest first", () => {
    const summaries = summarizeEntriesByDate([
      createEntry("2026-10-28", 100, "a"),
      createEntry("2026-10-29", 200, "b"),
      createEntry("2026-10-29", 300, "c"),
    ]);
    expect(summaries.map((item) => item.date)).toEqual(["2026-10-29", "2026-10-28"]);
    expect(summaries[0].calories).toBe(500);
    expect(summaries[0].entryCount).toBe(2);
  });

  it("uses null for missing dates instead of zero", () => {
    const summaries = summarizeEntriesByDate([createEntry("2026-10-29", 200, "a")]);
    const series = buildTrendSeries(summaries, "2026-10-27", "2026-10-29", "calories", () => 1800);
    expect(series.map((point) => point.value)).toEqual([null, null, 200]);
    expect(series.map((point) => point.target)).toEqual([1800, 1800, 1800]);
  });

  it("resolves relative ranges inclusively", () => {
    expect(resolveRangeStart("2026-10-29", "7")).toBe("2026-10-23");
    expect(resolveRangeStart("2026-10-29", "all", "2026-10-01")).toBe("2026-10-01");
  });
});