import {
  buildShareCardModel,
  buildShareCardSvg,
  formatKcal,
  monotoneCurvePath,
} from "./shareCard";
import type { HistoryDaySummary, WeightRecord } from "./types";

const days = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];
const weights = [73.1, 73.2, 72.9, 72.8, 72.9, 72.6, 72.5];
const calories = [1920, 1980, 1930, 1940, 1960, 1900, 1950];

const sampleSummaries: HistoryDaySummary[] = days.map((date, index) => ({
  date,
  calories: calories[index],
  protein: 150,
  carbs: 200,
  fat: 60,
  entryCount: 1,
}));

const sampleWeights: WeightRecord[] = days.map((date, index) => ({
  date,
  weightKg: weights[index],
  createdAt: `${date}T08:00:00.000Z`,
  updatedAt: `${date}T08:00:00.000Z`,
}));

describe("buildShareCardModel", () => {
  it("computes summary statistics and shared time indices for the sample range", () => {
    const model = buildShareCardModel({
      summaries: sampleSummaries,
      weightRecords: sampleWeights,
      startDate: days[0],
      endDate: days[6],
      selection: { diet: true, weight: true },
    });

    expect(model.dateRangeLabel).toBe("12.21 — 12.27");
    expect(model.weight).toMatchObject({ current: 72.5, first: 73.1, delta: -0.6, max: 73.2, min: 72.5 });
    expect(model.weight?.points.map((point) => point.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(model.diet).toMatchObject({
      recordedDays: 7,
      avgCalories: 1940,
      avgProtein: 150,
      avgCarbs: 200,
      avgFat: 60,
    });
  });

  it("does not treat unrecorded days as zero and keeps x positions aligned", () => {
    const model = buildShareCardModel({
      summaries: sampleSummaries.filter((_, index) => index !== 2),
      weightRecords: sampleWeights.filter((_, index) => index !== 1),
      startDate: days[0],
      endDate: days[6],
      selection: { diet: true, weight: true },
    });

    // 6 天记录的热量总和为 13580 - 1930 = 11650，均值约 1942
    expect(model.diet?.recordedDays).toBe(6);
    expect(model.diet?.avgCalories).toBe(Math.round(11650 / 6));
    expect(model.diet?.bars.map((bar) => bar.index)).toEqual([0, 1, 3, 4, 5, 6]);
    expect(model.weight?.points.map((point) => point.index)).toEqual([0, 2, 3, 4, 5, 6]);
  });

  it("handles single weight record and empty ranges without fake values", () => {
    const single = buildShareCardModel({
      summaries: [],
      weightRecords: sampleWeights.slice(0, 1),
      startDate: days[0],
      endDate: days[6],
      selection: { diet: true, weight: true },
    });
    expect(single.weight?.delta).toBeNull();
    expect(single.diet?.avgCalories).toBeNull();

    const svg = buildShareCardSvg(single);
    expect(svg).toContain("该区间暂无饮食记录");
    expect(svg).not.toContain("NaN");

    const emptyWeightSvg = buildShareCardSvg(
      buildShareCardModel({
        summaries: sampleSummaries,
        weightRecords: [],
        startDate: days[0],
        endDate: days[6],
        selection: { diet: false, weight: true },
      }),
    );
    expect(emptyWeightSvg).toContain("该区间暂无体重记录");
    expect(emptyWeightSvg).not.toContain("NaN");
  });
});

describe("buildShareCardSvg", () => {
  const base = {
    summaries: sampleSummaries,
    weightRecords: sampleWeights,
    startDate: days[0],
    endDate: days[6],
  };

  it("renders both modules when diet and weight are selected", () => {
    const svg = buildShareCardSvg(buildShareCardModel({ ...base, selection: { diet: true, weight: true } }));
    expect(svg).toContain('width="1080" height="1350"');
    expect(svg).toContain("当前体重");
    expect(svg).toContain("日均摄入");
    expect(svg).toContain("每日体重");
    expect(svg).toContain("每日热量");
    expect(svg).toContain("1,940");
    expect(svg).toContain("72.5");
    expect(svg).not.toContain("每日数据");
    // 左下角 App 品牌图标水印
    expect(svg).toContain("#2F4F3E");
    expect(svg).toContain("#DA7A5B");
    expect(svg).toContain("食记");
  });

  it("hides weight module for diet-only selection", () => {
    const svg = buildShareCardSvg(buildShareCardModel({ ...base, selection: { diet: true, weight: false } }));
    expect(svg).toContain("日均摄入");
    expect(svg).toContain("1,940");
    expect(svg).not.toContain("当前体重");
    expect(svg).not.toContain("区间变化");
    expect(svg).not.toContain("每日体重");
  });

  it("hides diet module for weight-only selection", () => {
    const svg = buildShareCardSvg(buildShareCardModel({ ...base, selection: { diet: false, weight: true } }));
    expect(svg).toContain("当前体重");
    expect(svg).toContain("72.5");
    expect(svg).not.toContain("日均摄入");
    expect(svg).not.toContain("蛋白质");
    expect(svg).not.toContain("每日摄入");
  });
});

describe("helpers", () => {
  it("formats thousands and monotone paths safely", () => {
    expect(formatKcal(1940)).toBe("1,940");
    expect(formatKcal(12850)).toBe("12,850");
    expect(monotoneCurvePath([])).toBe("");
    expect(monotoneCurvePath([[0, 10]])).toBe("");
    const path = monotoneCurvePath([
      [0, 10],
      [50, 30],
      [100, 25],
    ]);
    expect(path).toContain("C");
    expect(path).not.toContain("NaN");
  });
});
