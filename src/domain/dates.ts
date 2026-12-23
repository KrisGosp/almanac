export type Day = string & { readonly brand: "Day" }; // "YYYY-MM-DD", a day that exists
export type Time = string & { readonly brand: "Time" }; // "HH:MM", "00:00" to "23:59"
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // Monday is 1

/** Building a format is slow, and a page of sessions asks for the same zone many times a second. */
function perZone(options: Intl.DateTimeFormatOptions): (timeZone: string) => Intl.DateTimeFormat {
  const formats = new Map<string, Intl.DateTimeFormat>();
  return (timeZone) => {
    const format = formats.get(timeZone) ?? new Intl.DateTimeFormat("en-GB", { ...options, timeZone });
    formats.set(timeZone, format);
    return format;
  };
}

const dayFormat = perZone({ year: "numeric", month: "2-digit", day: "2-digit" });
const clockFormat = perZone({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function dayIn(timeZone: string, nowMs: number): Day {
  const parts = Object.fromEntries(
    dayFormat(timeZone)
      .formatToParts(nowMs)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}` as Day;
}

/** The time of day in a time zone, such as `09:05`. */
export function clockIn(timeZone: string, nowMs: number): string {
  return clockFormat(timeZone).format(nowMs);
}

/** Minutes since midnight on the clock in a time zone. */
export function minuteIn(timeZone: string, nowMs: number): number {
  const [hours, minutes] = clockIn(timeZone, nowMs).split(":").map(Number);
  return hours * 60 + minutes;
}

function utcMidnight(day: Day): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date));
}

export const isDay = (value: unknown): value is Day =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value as Day, 0) === value;

export const isTime = (value: unknown): value is Time => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function addDays(day: Day, n: number): Day {
  const at = utcMidnight(day);
  at.setUTCDate(at.getUTCDate() + n);
  return at.toISOString().slice(0, 10) as Day;
}

export function weekFrom(today: Day): readonly Day[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i));
}

/** The `count` days that end with `last`, oldest first. */
export function daysUntil(last: Day, count: number): readonly Day[] {
  return Array.from({ length: count }, (_, i) => addDays(last, i - count + 1));
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((utcMidnight(to).getTime() - utcMidnight(from).getTime()) / 86_400_000);
}

const partsFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const shortWeekdayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });

export function dayParts(day: Day): { weekday: string; weekdayShort: string; date: number; month: string } {
  const at = utcMidnight(day);
  const parts = Object.fromEntries(partsFormat.formatToParts(at).map(({ type, value }) => [type, value]));
  return { weekday: parts.weekday, weekdayShort: shortWeekdayFormat.format(at), date: Number(parts.day), month: parts.month };
}
