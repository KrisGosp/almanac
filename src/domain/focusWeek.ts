import type { AlmanacData, Session, Timer } from "./data";
import { daysUntil, sofiaDate, sofiaMinute, type SofiaDate } from "./dates";
import { elapsedMs } from "./focus";

/** Minutes since midnight on the day the block belongs to. */
export type Span = { startMin: number; endMin: number };
export type SessionBlock = Session & Span & { title: string };
export type FocusDay = { day: SofiaDate; minutes: number; blocks: readonly SessionBlock[] };
export type TaskTime = { title: string; minutes: number };
export type FocusWeek = { days: readonly FocusDay[]; minutes: number; tasks: readonly TaskTime[] };

/** A session belongs to the day it ended on. The part before that day's midnight is cut off. */
const spanUntil = (endMin: number, minutes: number): Span => ({ startMin: Math.max(0, endMin - minutes), endMin });

const sum = (entries: readonly { minutes: number }[]) => entries.reduce((total, { minutes }) => total + minutes, 0);

/** The finished sessions of the seven days that end today. Tasks with the same title share one line, longest time first. */
export function focusWeek(data: AlmanacData, today: SofiaDate): FocusWeek {
  const titles = new Map(data.tasks.map((task) => [task.id, task.title]));
  const byDay = Map.groupBy(data.sessions, (session) => sofiaDate(session.endedAtMs));
  const days = daysUntil(today, 7).map((day): FocusDay => {
    const blocks = (byDay.get(day) ?? []).map((session) => ({
      ...session,
      ...spanUntil(sofiaMinute(session.endedAtMs), session.minutes),
      title: titles.get(session.taskId) ?? "Deleted task",
    }));
    return { day, minutes: sum(blocks), blocks };
  });
  const byTitle = Map.groupBy(
    days.flatMap(({ blocks }) => blocks),
    ({ title }) => title,
  );
  const tasks = [...byTitle].map(([title, blocks]) => ({ title, minutes: sum(blocks) })).sort((a, b) => b.minutes - a.minutes);
  return { days, minutes: sum(days), tasks };
}

/** Where the running or paused session would sit if it ended now. */
export function liveSpan(timer: Timer, nowMs: number): Span | null {
  return timer.kind === "idle" ? null : spanUntil(sofiaMinute(nowMs), elapsedMs(timer, nowMs) / 60_000);
}

/** The whole hours the map shows: 8 to 18, and more when a session or now needs it. */
export function mapHours(days: readonly FocusDay[], nowMin: number): { from: number; to: number } {
  const blocks = days.flatMap((day) => day.blocks);
  const first = Math.min(8 * 60, nowMin - 30, ...blocks.map(({ startMin }) => startMin));
  const last = Math.max(18 * 60, nowMin + 30, ...blocks.map(({ endMin }) => endMin));
  return { from: Math.max(0, Math.floor(first / 60)), to: Math.min(24, Math.ceil(last / 60)) };
}

/** A recorded session stands out for its first minute. */
export const isFresh = (session: Session, nowMs: number) => nowMs - session.endedAtMs < 60_000;

/** Such as `1 h 29 min`. It breaks only between the hours and the minutes. */
export function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}\u00a0min`;
  return rest === 0 ? `${hours}\u00a0h` : `${hours}\u00a0h ${rest}\u00a0min`;
}
