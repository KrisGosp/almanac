import { isDay, isTime, type Day, type Time, type Weekday } from "./dates";

export type TaskId = string & { readonly brand: "TaskId" };
export type RepeatId = string & { readonly brand: "RepeatId" };
export type HabitId = string & { readonly brand: "HabitId" };
export type Task = { id: TaskId; title: string; day: Day; time: Time | null; done: boolean };
export type Pattern = { kind: "daily" } | { kind: "weekdays" } | { kind: "weekly"; days: readonly [Weekday, ...Weekday[]] };
export type Repeat = {
  id: RepeatId;
  title: string;
  time: Time | null;
  firstDay: Day;
  pattern: Pattern;
  doneDays: readonly Day[];
  skippedDays: readonly Day[];
};
export type Habit = { id: HabitId; name: string; doneDays: readonly Day[] };
export type TaskRef = { kind: "task"; id: TaskId } | { kind: "repeat"; id: RepeatId; day: Day };
export type Timer =
  { kind: "idle"; task: TaskRef | null } | { kind: "running"; task: TaskRef; startedAtMs: number; bankedMs: number } | { kind: "paused"; task: TaskRef; bankedMs: number };
export type Session = { task: TaskRef; endedAtMs: number; minutes: number };
export type City = { name: string; region: string | null; country: string; countryCode: string; latitude: number; longitude: number; timeZone: string };
export type Settings = { sessionSignal: boolean };
export type AlmanacData = {
  version: 2;
  tasks: readonly Task[];
  repeats: readonly Repeat[];
  habits: readonly Habit[];
  timer: Timer;
  sessions: readonly Session[];
  city: City;
  settings: Settings;
};

const sofia: City = { name: "Sofia", region: null, country: "Bulgaria", countryCode: "BG", latitude: 42.6977, longitude: 23.3219, timeZone: "Europe/Sofia" };

export const emptyData: AlmanacData = {
  version: 2,
  tasks: [],
  repeats: [],
  habits: [],
  timer: { kind: "idle", task: null },
  sessions: [],
  city: sofia,
  settings: { sessionSignal: true },
};

export type Obj = Record<string, unknown>;

export const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is string => typeof value === "string" && value !== "";
const isWithin = (value: unknown, limit: number): value is number => typeof value === "number" && Math.abs(value) <= limit;
/** An epoch time that `Date` can hold, or a length of time between two of them. */
const isMs = (value: unknown): value is number => isWithin(value, 8.64e15);
const isWeekday = (value: unknown): value is Weekday => isWithin(value, 7) && Number.isInteger(value) && value >= 1;

function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function list<T>(value: unknown, item: (entry: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: T[] = [];
  for (const entry of value) {
    const parsed = item(entry);
    if (parsed === undefined) return undefined;
    out.push(parsed);
  }
  return out;
}

const parseDays = (value: unknown) => list(value, (day) => (isDay(day) ? day : undefined));

function parseTask(entry: unknown): Task | undefined {
  if (!isObj(entry) || !isId(entry.id) || typeof entry.title !== "string" || !isDay(entry.day) || typeof entry.done !== "boolean") return undefined;
  if (entry.time !== null && !isTime(entry.time)) return undefined;
  return { id: entry.id as TaskId, title: entry.title, day: entry.day, time: entry.time, done: entry.done };
}

function parsePattern(value: unknown): Pattern | undefined {
  if (!isObj(value)) return undefined;
  if (value.kind === "daily" || value.kind === "weekdays") return { kind: value.kind };
  if (value.kind !== "weekly") return undefined;
  const [first, ...rest] = list(value.days, (day) => (isWeekday(day) ? day : undefined)) ?? [];
  return first && { kind: "weekly", days: [first, ...rest] };
}

function parseRepeat(entry: unknown): Repeat | undefined {
  if (!isObj(entry) || !isId(entry.id) || typeof entry.title !== "string" || !isDay(entry.firstDay)) return undefined;
  if (entry.time !== null && !isTime(entry.time)) return undefined;
  const pattern = parsePattern(entry.pattern);
  const doneDays = parseDays(entry.doneDays);
  const skippedDays = parseDays(entry.skippedDays);
  if (!pattern || !doneDays || !skippedDays) return undefined;
  return { id: entry.id as RepeatId, title: entry.title, time: entry.time, firstDay: entry.firstDay, pattern, doneDays, skippedDays };
}

function parseHabit(entry: unknown): Habit | undefined {
  if (!isObj(entry) || !isId(entry.id) || typeof entry.name !== "string") return undefined;
  const doneDays = parseDays(entry.doneDays);
  return doneDays && { id: entry.id as HabitId, name: entry.name, doneDays };
}

function parseRef(value: unknown): TaskRef | undefined {
  if (!isObj(value) || !isId(value.id)) return undefined;
  if (value.kind === "task") return { kind: "task", id: value.id as TaskId };
  return value.kind === "repeat" && isDay(value.day) ? { kind: "repeat", id: value.id as RepeatId, day: value.day } : undefined;
}

function parseSession(entry: unknown): Session | undefined {
  if (!isObj(entry) || !isMs(entry.endedAtMs) || !isMs(entry.minutes) || !isMs(entry.endedAtMs - entry.minutes * 60_000)) return undefined;
  const task = parseRef(entry.task);
  return task && { task, endedAtMs: entry.endedAtMs, minutes: entry.minutes };
}

function parseTimer(value: unknown): Timer | undefined {
  if (!isObj(value)) return undefined;
  if (value.kind === "idle" && value.task === null) return { kind: "idle", task: null };
  const task = parseRef(value.task);
  if (!task) return undefined;
  if (value.kind === "idle") return { kind: "idle", task };
  const { startedAtMs, bankedMs } = value;
  if (!isMs(bankedMs)) return undefined;
  if (value.kind === "paused") return { kind: "paused", task, bankedMs };
  if (value.kind === "running" && isMs(startedAtMs) && isMs(startedAtMs - bankedMs)) return { kind: "running", task, startedAtMs, bankedMs };
  return undefined;
}

export function parseCity(value: unknown): City | undefined {
  if (!isObj(value)) return undefined;
  const { name, region, country, countryCode, latitude, longitude, timeZone } = value;
  if (typeof name !== "string" || (region !== null && typeof region !== "string") || typeof country !== "string" || typeof countryCode !== "string") return undefined;
  if (!isWithin(latitude, 90) || !isWithin(longitude, 180) || !isTimeZone(timeZone)) return undefined;
  return { name, region, country, countryCode, latitude, longitude, timeZone };
}

export function parseData(json: unknown): AlmanacData | undefined {
  if (!isObj(json) || json.version !== 2) return undefined;
  const tasks = list(json.tasks, parseTask);
  const repeats = list(json.repeats, parseRepeat);
  const habits = list(json.habits, parseHabit);
  const timer = parseTimer(json.timer);
  const sessions = list(json.sessions, parseSession);
  const city = parseCity(json.city);
  if (!tasks || !repeats || !habits || !timer || !sessions || !city) return undefined;
  if (!isObj(json.settings) || typeof json.settings.sessionSignal !== "boolean") return undefined;
  return { version: 2, tasks, repeats, habits, timer, sessions, city, settings: { sessionSignal: json.settings.sessionSignal } };
}

export function parseDataText(text: string): AlmanacData | undefined {
  try {
    return parseData(JSON.parse(text));
  } catch {
    return undefined;
  }
}
