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

describe("backup parsing", () => {
  it("accepts a valid version 1 backup", () => {
    expect(parseBackupJson(validBackup)).toMatchObject({ version: 1, goals: [], streakEvent: { name: "健身" } });
  });

  it("rejects malformed or unsupported backups", () => {
    expect(() => parseBackupJson("not json")).toThrow("不是有效的 JSON");
    expect(() => parseBackupJson(JSON.stringify({ version: 2, goals: [], foods: [], entries: [] }))).toThrow(
      "不支持",
    );
    expect(() => parseBackupJson(JSON.stringify({ version: 1, goals: [] }))).toThrow("缺少必要数据");
  });
});