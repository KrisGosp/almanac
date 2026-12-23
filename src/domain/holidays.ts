import type { SofiaDate } from "./dates";

export type Holiday = { day: SofiaDate; name: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export function yearsOf(week: readonly SofiaDate[]): readonly number[] {
  return [...new Set(week.map((day) => Number(day.slice(0, 4))))].sort((a, b) => a - b);
}

export function parseHolidays(json: unknown): readonly Holiday[] | undefined {
  if (!Array.isArray(json)) return undefined;
  const holidays: Holiday[] = [];
  for (const item of json) {
    if (!isRecord(item)) return undefined;
    const { date, name } = item;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
    if (typeof name !== "string" || name === "") return undefined;
    holidays.push({ day: date as SofiaDate, name });
  }
  return holidays;
}

export function holidayNames(holidays: readonly Holiday[], day: SofiaDate): readonly string[] {
  return [...new Set(holidays.filter((holiday) => holiday.day === day).map((holiday) => holiday.name))];
}
