import { addDays, listDateKeys } from "./date";
import { sumEntries } from "./nutrition";
import type { DailyEntry, HistoryDaySummary, TrendMetric } from "./types";

export function summarizeEntriesByDate(entries: DailyEntry[]): HistoryDaySummary[] {
  const groups = new Map<string, DailyEntry[]>();
  for (const entry of entries) {
    const group = groups.get(entry.date) ?? [];
    group.push(entry);
    groups.set(entry.date, group);
  }

  return [...groups.entries()]
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([date, dateEntries]) => {
      const totals = sumEntries(dateEntries);
      return {
        date,
        ...totals,
        entryCount: dateEntries.length,
      };
    });
}

export interface TrendPoint {
  date: string;
  value: number | null;
  target: number | null;
}

export function buildTrendSeries(
  summaries: HistoryDaySummary[],
  start: string,
  end: string,
  metric: TrendMetric,
  targetForDate: (date: string) => number | null,
): TrendPoint[] {
  const values = new Map(summaries.map((summary) => [summary.date, summary[metric]]));
  return listDateKeys(start, end).map((date) => ({
    date,
    value: values.get(date) ?? null,
    target: targetForDate(date),
  }));
}

export function resolveRangeStart(end: string, range: "7" | "30" | "90" | "all", earliest?: string): string {
  if (range === "all") return earliest ?? end;
  return addDays(end, -(Number(range) - 1));
}

export function latestRecordedDate(summaries: HistoryDaySummary[]): string | null {
  return summaries[0]?.date ?? null;
}