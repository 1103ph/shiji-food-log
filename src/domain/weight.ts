import { formatNutrient, roundTo } from "./nutrition";
import type { WeightRecord } from "./types";

export const WEIGHT_MIN_KG = 20;
export const WEIGHT_MAX_KG = 400;

export interface WeightPoint {
  date: string;
  weightKg: number;
}

export function normalizeWeightKg(value: number): number {
  return roundTo(value, 1);
}

export function isValidWeightKg(value: number): boolean {
  return Number.isFinite(value) && value >= WEIGHT_MIN_KG && value <= WEIGHT_MAX_KG;
}

export function formatWeightKg(value: number): string {
  return formatNutrient(value, 1);
}

export function weightChange(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined) return null;
  return roundTo(current - previous, 1);
}

export function latestWeightRecord(records: WeightRecord[]): WeightRecord | null {
  let latest: WeightRecord | null = null;
  for (const record of records) {
    if (!latest || record.date > latest.date) latest = record;
  }
  return latest;
}

export function previousWeightRecord(records: WeightRecord[], date: string): WeightRecord | null {
  let previous: WeightRecord | null = null;
  for (const record of records) {
    if (record.date < date && (!previous || record.date > previous.date)) previous = record;
  }
  return previous;
}
