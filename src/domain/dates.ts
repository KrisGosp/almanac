export type SofiaDate = string & { readonly brand: "SofiaDate" };

const sofiaFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" });

export function sofiaDate(nowMs: number): SofiaDate {
  const parts = Object.fromEntries(sofiaFormat.formatToParts(nowMs).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}` as SofiaDate;
}

const sofiaClockFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** The time of day in Sofia, such as `09:05`. */
export function sofiaClock(nowMs: number): string {
  return sofiaClockFormat.format(nowMs);
}

/** Minutes since midnight on the clock in Sofia. */
export function sofiaMinute(nowMs: number): number {
  const [hours, minutes] = sofiaClock(nowMs).split(":").map(Number);
  return hours * 60 + minutes;
}

function utcMidnight(day: SofiaDate): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date));
}

export function addDays(day: SofiaDate, n: number): SofiaDate {
  const at = utcMidnight(day);
  at.setUTCDate(at.getUTCDate() + n);
  return at.toISOString().slice(0, 10) as SofiaDate;
}

export function weekFrom(today: SofiaDate): readonly SofiaDate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i));
}

/** The `count` days that end with `last`, oldest first. */
export function daysUntil(last: SofiaDate, count: number): readonly SofiaDate[] {
  return Array.from({ length: count }, (_, i) => addDays(last, i - count + 1));
}

export function daysBetween(from: SofiaDate, to: SofiaDate): number {
  return Math.round((utcMidnight(to).getTime() - utcMidnight(from).getTime()) / 86_400_000);
}

const partsFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const shortWeekdayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });

export function dayParts(day: SofiaDate): { weekday: string; weekdayShort: string; date: number; month: string } {
  const at = utcMidnight(day);
  const parts = Object.fromEntries(partsFormat.formatToParts(at).map(({ type, value }) => [type, value]));
  return { weekday: parts.weekday, weekdayShort: shortWeekdayFormat.format(at), date: Number(parts.day), month: parts.month };
}
