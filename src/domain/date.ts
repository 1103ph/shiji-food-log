const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(value: string): Date {
  if (!DATE_KEY_PATTERN.test(value)) {
    throw new Error(`无效日期：${value}`);
  }
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function todayKey(now = new Date()): string {
  return toDateKey(now);
}

export function addDays(dateKey: string, amount: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

export function compareDateKeys(left: string, right: string): number {
  return left.localeCompare(right);
}

export function formatDateLabel(dateKey: string, now = new Date()): string {
  const date = parseDateKey(dateKey);
  const today = todayKey(now);
  if (dateKey === today) return "今天";
  if (dateKey === addDays(today, -1)) return "昨天";
  if (dateKey === addDays(today, 1)) return "明天";

  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function formatShortDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatFullDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function daysBetween(start: string, end: string): number {
  const milliseconds = parseDateKey(end).getTime() - parseDateKey(start).getTime();
  return Math.round(milliseconds / 86_400_000);
}

export function listDateKeys(start: string, end: string): string[] {
  const length = daysBetween(start, end);
  if (length < 0) return [];
  return Array.from({ length: length + 1 }, (_, index) => addDays(start, index));
}
export function inclusiveDaysSince(startDate: string, endDate: string): number {
  const difference = daysBetween(startDate, endDate);
  return difference < 0 ? 0 : difference + 1;
}