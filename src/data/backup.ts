import type { BackupPayload, WeightRecord } from "../domain/types";
import { isValidWeightKg } from "../domain/weight";

function isWeightRecord(value: unknown): value is WeightRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<WeightRecord>;
  return (
    typeof record.date === "string" &&
    isValidWeightKg(Number(record.weightKg)) &&
    typeof record.createdAt === "string" &&
    typeof record.updatedAt === "string"
  );
}

export function parseBackupJson(text: string): BackupPayload {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("备份文件不是有效的 JSON");
  }

  if (!value || typeof value !== "object") throw new Error("备份文件格式不正确");
  const payload = value as Partial<BackupPayload>;
  if (payload.version !== 1 && payload.version !== 2) throw new Error("不支持该备份文件版本");
  if (!Array.isArray(payload.goals) || !Array.isArray(payload.foods) || !Array.isArray(payload.entries)) {
    throw new Error("备份文件缺少必要数据");
  }
  if (payload.profile !== null && (typeof payload.profile !== "object" || payload.profile?.id !== "me")) {
    throw new Error("备份中的个人档案格式不正确");
  }
  if (payload.streakEvent && (typeof payload.streakEvent !== "object" || payload.streakEvent.id !== "me")) {
    throw new Error("备份中的坚持事件格式不正确");
  }
  if (payload.version === 2 && !Array.isArray(payload.weights)) {
    throw new Error("备份文件缺少体重记录");
  }
  if (payload.weights !== undefined && (!Array.isArray(payload.weights) || !payload.weights.every(isWeightRecord))) {
    throw new Error("备份中的体重记录格式不正确");
  }

  return payload as BackupPayload;
}

export function downloadBackup(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `食记备份-${payload.exportedAt.slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}