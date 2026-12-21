import type { SofiaDate } from "./dates";

export type TaskId = string & { readonly brand: "TaskId" };
export type HabitId = string & { readonly brand: "HabitId" };
export type Task = { id: TaskId; title: string; day: SofiaDate; done: boolean };
export type Habit = { id: HabitId; name: string; doneDays: readonly SofiaDate[] };
export type Timer =
  | { kind: "idle"; taskId: TaskId | null }
  | { kind: "running"; taskId: TaskId; startedAtMs: number; bankedMs: number }
  | { kind: "paused"; taskId: TaskId; bankedMs: number };
export type Session = { taskId: TaskId; endedAtMs: number; minutes: number };
export type AlmanacData = {
  version: 1;
  tasks: readonly Task[];
  habits: readonly Habit[];
  timer: Timer;
  sessions: readonly Session[];
};

export const emptyData: AlmanacData = { version: 1, tasks: [], habits: [], timer: { kind: "idle", taskId: null }, sessions: [] };

type Obj = Record<string, unknown>;

const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is string => typeof value === "string" && value !== "";
const isNum = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isDay = (value: unknown): value is SofiaDate => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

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

function parseTask(entry: unknown): Task | undefined {
  if (!isObj(entry) || !isId(entry.id) || typeof entry.title !== "string" || !isDay(entry.day) || typeof entry.done !== "boolean") return undefined;
  return { id: entry.id as TaskId, title: entry.title, day: entry.day, done: entry.done };
}

function parseHabit(entry: unknown): Habit | undefined {
  if (!isObj(entry) || !isId(entry.id) || typeof entry.name !== "string") return undefined;
  const doneDays = list(entry.doneDays, (day) => (isDay(day) ? day : undefined));
  return doneDays && { id: entry.id as HabitId, name: entry.name, doneDays };
}

function parseSession(entry: unknown): Session | undefined {
  if (!isObj(entry) || !isId(entry.taskId) || !isNum(entry.endedAtMs) || !isNum(entry.minutes)) return undefined;
  return { taskId: entry.taskId as TaskId, endedAtMs: entry.endedAtMs, minutes: entry.minutes };
}

function parseTimer(value: unknown): Timer | undefined {
  if (!isObj(value)) return undefined;
  if (value.kind === "idle") {
    if (value.taskId === null) return { kind: "idle", taskId: null };
    return isId(value.taskId) ? { kind: "idle", taskId: value.taskId as TaskId } : undefined;
  }
  if (!isId(value.taskId) || !isNum(value.bankedMs)) return undefined;
  const taskId = value.taskId as TaskId;
  if (value.kind === "paused") return { kind: "paused", taskId, bankedMs: value.bankedMs };
  if (value.kind === "running" && isNum(value.startedAtMs)) return { kind: "running", taskId, startedAtMs: value.startedAtMs, bankedMs: value.bankedMs };
  return undefined;
}

export function parseData(json: unknown): AlmanacData | undefined {
  if (!isObj(json) || json.version !== 1) return undefined;
  const tasks = list(json.tasks, parseTask);
  const habits = list(json.habits, parseHabit);
  const timer = parseTimer(json.timer);
  const sessions = list(json.sessions, parseSession);
  if (!tasks || !habits || !timer || !sessions) return undefined;
  return { version: 1, tasks, habits, timer, sessions };
}

export function parseDataText(text: string): AlmanacData | undefined {
  try {
    return parseData(JSON.parse(text));
  } catch {
    return undefined;
  }
}
