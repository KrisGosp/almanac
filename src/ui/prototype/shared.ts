// PROTOTYPE, throwaway. Data helpers only; every variant owns its layout.
import type { AlmanacData, Habit, Session, TaskId } from "../../domain/data";
import { addDays, dayParts, sofiaDate, type SofiaDate } from "../../domain/dates";
import { elapsedMs } from "../../domain/focus";
import { streak } from "../../domain/habits";
import { focusActions } from "../focus/focusActions";
import { useTimer } from "../focus/useTimer";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const clockText = (ms: number) => clock.format(ms);
export function sofiaMinutes(ms: number): number {
  const [hours, minutes] = clockText(ms).split(":").map(Number);
  return hours * 60 + minutes;
}

export function durationText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function dayName(day: SofiaDate, today: SofiaDate): string {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  const { weekday, date, month } = dayParts(day);
  return `${weekday} ${date} ${month}`;
}

/** 0 is Monday. */
export const weekdayIndex = (day: SofiaDate) => (new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7;
export const lastDays = (today: SofiaDate, count: number) => Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));

export function streakText(habit: Habit, today: SofiaDate): string {
  const count = streak(habit, today);
  if (habit.doneDays.includes(today)) return count === 1 ? "Started again today" : `${count} days in a row`;
  if (count > 0) return `Tick today to make it ${count + 1} days`;
  const last = habit.doneDays.at(-1);
  if (!last) return "Not started yet";
  const ago = Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000);
  return `Last done ${ago} days ago`;
}

export type Entry = Session & { key: string; title: string; day: SofiaDate; startMin: number; endMin: number; fresh: boolean };

function entriesOf(data: AlmanacData, now: number): readonly Entry[] {
  return data.sessions.map((session) => {
    const endMin = sofiaMinutes(session.endedAtMs);
    return {
      ...session,
      key: `${session.endedAtMs}-${session.taskId}`,
      title: data.tasks.find((task) => task.id === session.taskId)?.title ?? "Deleted task",
      day: sofiaDate(session.endedAtMs),
      startMin: Math.max(0, endMin - session.minutes),
      endMin,
      fresh: now - session.endedAtMs < 60_000,
    };
  });
}

export const total = (entries: readonly Entry[]) => entries.reduce((sum, entry) => sum + entry.minutes, 0);

export function useFocus() {
  const data = useAlmanac();
  const timer = useTimer();
  const now = useNow(1000);
  if (now === null || timer.today === null) return null;
  const elapsedMin = elapsedMs(timer.timer, now) / 60_000;
  const nowMin = sofiaMinutes(now);
  return {
    ...timer,
    today: timer.today,
    entries: entriesOf(data, now),
    nowMin,
    /** The session in progress, placed so that it ends now. */
    live: timer.timer.kind === "idle" ? null : { startMin: nowMin - elapsedMin, endMin: nowMin },
    idle: timer.timer.kind === "idle",
    running: timer.timer.kind === "running",
  };
}
export type FocusState = NonNullable<ReturnType<typeof useFocus>>;

export function startTask(id: TaskId) {
  focusActions.choose(id);
  focusActions.start();
}
