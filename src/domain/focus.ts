import { addDays, sofiaDate, type SofiaDate } from "./dates";
import type { AlmanacData, Task, TaskId, Timer } from "./data";
import { toggleTask } from "./tasks";

export const sessionMs = 25 * 60_000;
const minuteMs = 60_000;

const noTask: Timer = { kind: "idle", taskId: null };

function withTimer(data: AlmanacData, timer: Timer): AlmanacData {
  return { ...data, timer };
}

/** The timer as the page sees it. A timer whose task was deleted, or an idle timer whose task is done, reads as idle with no task. */
export function focusOf(data: AlmanacData): Timer {
  const { timer } = data;
  const task = data.tasks.find((entry) => entry.id === timer.taskId);
  return !task || (task.done && timer.kind === "idle") ? noTask : timer;
}

export function elapsedMs(timer: Timer, nowMs: number): number {
  if (timer.kind === "idle") return 0;
  return timer.kind === "paused" ? timer.bankedMs : timer.bankedMs + (nowMs - timer.startedAtMs);
}

/** Records a 25 minute session when a running timer has reached 25 minutes. Returns `data` itself otherwise. */
export function complete(data: AlmanacData, nowMs: number): AlmanacData {
  const timer = focusOf(data);
  if (timer.kind !== "running" || elapsedMs(timer, nowMs) < sessionMs) return data;
  const session = { taskId: timer.taskId, endedAtMs: timer.startedAtMs + sessionMs - timer.bankedMs, minutes: 25 };
  return { ...data, timer: { kind: "idle", taskId: timer.taskId }, sessions: [...data.sessions, session] };
}

export function choose(data: AlmanacData, taskId: TaskId | null): AlmanacData {
  const timer = focusOf(data);
  if (timer.kind !== "idle" || timer.taskId === taskId) return data;
  if (taskId !== null && !data.tasks.some((task) => task.id === taskId && !task.done)) return data;
  return withTimer(data, { kind: "idle", taskId });
}

export function start(data: AlmanacData, nowMs: number): AlmanacData {
  const done = complete(data, nowMs);
  const timer = focusOf(done);
  if (timer.kind === "idle" && timer.taskId !== null) return withTimer(done, { kind: "running", taskId: timer.taskId, startedAtMs: nowMs, bankedMs: 0 });
  if (timer.kind === "paused") return withTimer(done, { kind: "running", taskId: timer.taskId, startedAtMs: nowMs, bankedMs: timer.bankedMs });
  return done;
}

export function pause(data: AlmanacData, nowMs: number): AlmanacData {
  const done = complete(data, nowMs);
  const timer = focusOf(done);
  if (timer.kind !== "running") return done;
  return withTimer(done, { kind: "paused", taskId: timer.taskId, bankedMs: elapsedMs(timer, nowMs) });
}

export function reset(data: AlmanacData, nowMs: number): AlmanacData {
  const done = complete(data, nowMs);
  const timer = focusOf(done);
  return timer.kind === "idle" ? done : withTimer(done, { kind: "idle", taskId: timer.taskId });
}

export function finish(data: AlmanacData, nowMs: number, today: SofiaDate): AlmanacData {
  const done = complete(data, nowMs);
  const timer = focusOf(done);
  if (timer.taskId === null) return done;
  const minutes = Math.floor(elapsedMs(timer, nowMs) / minuteMs);
  const sessions = minutes >= 1 ? [...done.sessions, { taskId: timer.taskId, endedAtMs: nowMs, minutes }] : done.sessions;
  const task = done.tasks.find((entry) => entry.id === timer.taskId);
  const ticked = task?.done ? done : toggleTask(done, timer.taskId, today);
  return { ...ticked, timer: noTask, sessions };
}

/** What a task's checkbox does. Ticking the timer's task is the same as Finish task. */
export function tickTask(data: AlmanacData, id: TaskId, nowMs: number, today: SofiaDate): AlmanacData {
  if (data.timer.taskId !== id) return toggleTask(data, id, today);
  const task = data.tasks.find((entry) => entry.id === id);
  if (!task?.done) return finish(data, nowMs, today);
  const unticked = toggleTask(data, id, today);
  return data.timer.kind === "idle" ? withTimer(unticked, noTask) : unticked;
}

/** Unfinished tasks of the week, carried-over ones included. */
export function pickable(data: AlmanacData, today: SofiaDate): readonly Task[] {
  const last = addDays(today, 6);
  return data.tasks.filter((task) => !task.done && task.day <= last);
}

export function todaySummary(data: AlmanacData, today: SofiaDate): string {
  const todays = data.sessions.filter((session) => sofiaDate(session.endedAtMs) === today);
  if (todays.length === 0) return "No sessions today";
  const minutes = todays.reduce((sum, session) => sum + session.minutes, 0);
  return `${todays.length} ${todays.length === 1 ? "session" : "sessions"} today, ${minutes} min`;
}

export function remainingMs(timer: Timer, nowMs: number): number {
  return Math.min(sessionMs, Math.max(0, sessionMs - elapsedMs(timer, nowMs)));
}

/** `mm:ss`, rounded up to the whole second. */
export function remainingText(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
