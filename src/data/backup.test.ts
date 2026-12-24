import { parseBackupJson } from "./backup";

const validBackup = JSON.stringify({
  version: 1,
  exportedAt: "2026-10-29T00:00:00.000Z",
  profile: null,
  goals: [],
  foods: [],
  entries: [],
  streakEvent: { id: "me", name: "健身", startDate: "2026-10-01", createdAt: "2026-10-01T00:00:00.000Z", updatedAt: "2026-10-01T00:00:00.000Z" },
});

const validWeightBackup = JSON.stringify({
  version: 2,
  exportedAt: "2026-12-24T00:00:00.000Z",
  profile: null,
  goals: [],
  foods: [],
  entries: [],
  weights: [
    {
      date: "2026-12-23",
      weightKg: 72.5,
      createdAt: "2026-12-23T00:00:00.000Z",
      updatedAt: "2026-12-23T00:00:00.000Z",
    },
  ],
});

describe("backup parsing", () => {
  it("accepts valid version 1 and version 2 backups", () => {
    expect(parseBackupJson(validBackup)).toMatchObject({ version: 1, goals: [], streakEvent: { name: "健身" } });
    expect(parseBackupJson(validWeightBackup)).toMatchObject({
      version: 2,
      weights: [{ date: "2026-12-23", weightKg: 72.5 }],
    });
  });

  it("rejects malformed or unsupported backups", () => {
    expect(() => parseBackupJson("not json")).toThrow("不是有效的 JSON");
    expect(() => parseBackupJson(JSON.stringify({ version: 3, goals: [], foods: [], entries: [] }))).toThrow(
      "不支持",
    );
    expect(() => parseBackupJson(JSON.stringify({ version: 1, goals: [] }))).toThrow("缺少必要数据");
    expect(() =>
      parseBackupJson(JSON.stringify({ version: 2, profile: null, goals: [], foods: [], entries: [] })),
    ).toThrow("缺少体重记录");
    expect(() =>
      parseBackupJson(
        JSON.stringify({
          ...JSON.parse(validWeightBackup),
          weights: [{ date: "2026-12-23", weightKg: 5, createdAt: "x", updatedAt: "x" }],
        }),
      ),
    ).toThrow("体重记录格式不正确");
  });
});