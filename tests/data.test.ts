import { describe, expect, it } from "vitest";
import { emptyData, parseData, parseDataText, type AlmanacData, type Habit, type HabitId, type RepeatId, type Session, type Task, type TaskId, type Timer } from "../src/domain/data";
import type { Day } from "../src/domain/dates";
import { choose, complete, finish, focusOf, pause, reset, start, tickTask, todaySummary } from "../src/domain/focus";
import { focusWeek } from "../src/domain/focusWeek";
import { addHabit, removeHabit, toggleHabitDay } from "../src/domain/habits";
import { addTask, moveTask, removeTask, toggleTask } from "../src/domain/tasks";
import { savedPreset } from "./support/stub-apis.mjs";

const full = savedPreset("v2-full") as AlmanacData;
const reread = (value: unknown) => parseDataText(JSON.stringify(value));
const day = (value: string) => value as Day;
const today = day("2026-12-21");
const now = Date.parse("2026-12-21T09:00:00+02:00");
const task = { kind: "task", id: "cards" as TaskId } as const;
const repeat = { kind: "repeat", id: "water" as RepeatId, day: today } as const;

describe("parseData", () => {
  it("reads emptyData and v2-full back unchanged after stringify", () => {
    expect(reread(emptyData)).toEqual(emptyData);
    expect(reread(full)).toEqual(full);
    expect(JSON.stringify(reread(full))).toBe(JSON.stringify(full));
  });

  it("v2-full uses every field, both task references and every pattern", () => {
    expect(full.tasks.map(({ time }) => time === null)).toContain(true);
    expect(full.tasks.map(({ time }) => time === null)).toContain(false);
    expect(new Set(full.repeats.map(({ pattern }) => pattern.kind))).toEqual(new Set(["daily", "weekdays", "weekly"]));
    expect(full.repeats.some(({ doneDays, skippedDays }) => doneDays.length > 0 && skippedDays.length > 0)).toBe(true);
    expect(new Set(full.sessions.map((session) => session.task.kind))).toEqual(new Set(["task", "repeat"]));
    expect(full.city).not.toEqual(emptyData.city);
    expect(full.settings).not.toEqual(emptyData.settings);
  });

  it("reads every variant of the timer and of the region back unchanged", () => {
    const timers: Timer[] = [{ kind: "idle", task: null }];
    for (const ref of [task, repeat]) {
      timers.push({ kind: "idle", task: ref }, { kind: "paused", task: ref, bankedMs: 5 }, { kind: "running", task: ref, startedAtMs: now, bankedMs: -5 });
    }
    for (const timer of timers) expect(reread({ ...full, timer })).toEqual({ ...full, timer });
    const noRegion = { ...full, city: { ...full.city, region: null } };
    expect(reread(noRegion)).toEqual(noRegion);
  });

  const withTask = (bad: object) => ({ ...full, tasks: [{ ...full.tasks[0], ...bad }] });
  const withRepeat = (bad: object) => ({ ...full, repeats: [{ ...full.repeats[0], ...bad }] });
  const withCity = (bad: object) => ({ ...full, city: { ...full.city, ...bad } });
  const withSession = (bad: object) => ({ ...full, sessions: [{ ...full.sessions[0], ...bad }] });
  const running = { kind: "running", task, startedAtMs: now, bankedMs: 0 };

  it.each<[string, unknown]>([
    ["the MVP's version", { ...full, version: 1 }],
    ["a later version", { ...full, version: 3 }],
    ["a task without an id", withTask({ id: "" })],
    ["a title that is not text", withTask({ title: 4 })],
    ["a done flag that is not a boolean", withTask({ done: "yes" })],
    ["a day that is not a date", withTask({ day: "tomorrow" })],
    ["31 February as a task's day", withTask({ day: "2026-02-31" })],
    ["month 13 as a task's day", withTask({ day: "2026-13-01" })],
    ["29 February in a year without one, as a habit's day", { ...full, habits: [{ ...full.habits[0], doneDays: ["2027-02-29"] }] }],
    ["31 June as a repeat's first day", withRepeat({ firstDay: "2026-06-31" })],
    ["31 June as a repeat's ticked day", withRepeat({ doneDays: ["2026-06-31"] })],
    ["31 June as a repeat's skipped day", withRepeat({ skippedDays: ["2026-06-31"] })],
    ["31 June in a reference to a repeat", { ...full, timer: { kind: "idle", task: { ...repeat, day: "2026-06-31" } } }],
    ["24:00", withTask({ time: "24:00" })],
    ["12:60", withTask({ time: "12:60" })],
    ["7:00", withTask({ time: "7:00" })],
    ["a missing time", withTask({ time: undefined })],
    ["24:00 on a repeat", withRepeat({ time: "24:00" })],
    ["an unknown pattern", withRepeat({ pattern: { kind: "monthly" } })],
    ["an empty weekly list", withRepeat({ pattern: { kind: "weekly", days: [] } })],
    ["weekday 0", withRepeat({ pattern: { kind: "weekly", days: [0] } })],
    ["weekday 8", withRepeat({ pattern: { kind: "weekly", days: [1, 8] } })],
    ["weekday 1.5", withRepeat({ pattern: { kind: "weekly", days: [1.5] } })],
    ["a time zone that Intl rejects", withCity({ timeZone: "Europe/Atlantis" })],
    ["an empty time zone", withCity({ timeZone: "" })],
    ["a missing time zone", withCity({ timeZone: undefined })],
    ["latitude 90.1", withCity({ latitude: 90.1 })],
    ["longitude -180.1", withCity({ longitude: -180.1 })],
    ["a latitude that is not a number", withCity({ latitude: null })],
    ["a session end that Date cannot hold", withSession({ endedAtMs: 8.64e15 + 1 })],
    ["a session whose start Date cannot hold", withSession({ minutes: 8.64e15 })],
    ["a session end that is not a number", withSession({ endedAtMs: null })],
    ["a timer start that Date cannot hold", { ...full, timer: { ...running, startedAtMs: 9e15 } }],
    ["a running time that Date cannot hold", { ...full, timer: { ...running, bankedMs: -8.64e15 } }],
    ["a paused time that Date cannot hold", { ...full, timer: { kind: "paused", task, bankedMs: 9e15 } }],
    ["a running timer with no task", { ...full, timer: { ...running, task: null } }],
    ["an unknown timer", { ...full, timer: { kind: "sleeping", task } }],
    ["an unknown reference", withSession({ task: { kind: "habit", id: "run" } })],
    ["a missing switch", { ...full, settings: {} }],
  ])("rejects %s", (_name, value) => {
    expect(parseData(value)).toBeUndefined();
  });

  it("rejects data with any field missing, and values that are not objects", () => {
    for (const key of Object.keys(full)) expect(parseData({ ...full, [key]: undefined }), key).toBeUndefined();
    for (const value of [null, undefined, "text", 3, true, [], [full]]) expect(parseData(value)).toBeUndefined();
  });

  it("returns undefined for text that is not JSON", () => {
    expect(parseDataText("{not json")).toBeUndefined();
  });
});

describe("domain actions on v2-full", () => {
  const cards = task.id;
  const run = "run" as HabitId;
  const idle: AlmanacData = { ...full, timer: { kind: "idle", task } };
  const running: AlmanacData = { ...full, timer: { kind: "running", task, startedAtMs: now - 5 * 60_000, bankedMs: 0 } };
  const paused: AlmanacData = { ...full, timer: { kind: "paused", task, bankedMs: 60_000 } };
  type Key = keyof AlmanacData;

  it.each<[string, AlmanacData, (data: AlmanacData) => AlmanacData, Key[]]>([
    ["addTask", full, (data) => addTask(data, "New", today, "new" as TaskId), ["tasks"]],
    ["toggleTask", full, (data) => toggleTask(data, cards, today), ["tasks"]],
    ["removeTask", full, (data) => removeTask(data, cards), ["tasks"]],
    ["moveTask", full, (data) => moveTask(data, cards, day("2026-12-24"), today), ["tasks"]],
    ["addHabit", full, (data) => addHabit(data, "New", "new" as HabitId), ["habits"]],
    ["removeHabit", full, (data) => removeHabit(data, run), ["habits"]],
    ["toggleHabitDay", full, (data) => toggleHabitDay(data, run, today), ["habits"]],
    ["choose", full, (data) => choose(data, cards), ["timer"]],
    ["start", idle, (data) => start(data, now), ["timer"]],
    ["pause", running, (data) => pause(data, now), ["timer"]],
    ["reset", paused, (data) => reset(data, now), ["timer"]],
    ["complete", running, (data) => complete(data, now + 25 * 60_000), ["timer", "sessions"]],
    ["finish", running, (data) => finish(data, now, today), ["timer", "sessions", "tasks"]],
    ["tickTask on the timer's task", running, (data) => tickTask(data, cards, now, today), ["timer", "sessions", "tasks"]],
    ["tickTask on another task", full, (data) => tickTask(data, "tree" as TaskId, now, today), ["tasks"]],
  ])("%s changes only its own fields", (_name, before, act, owned) => {
    const copy = structuredClone(before);
    const after = act(before);
    expect(before).toEqual(copy);
    expect(after).not.toEqual(before);
    for (const key of Object.keys(before) as Key[]) {
      if (owned.includes(key)) expect(after[key], key).not.toEqual(before[key]);
      else expect(after[key], key).toEqual(before[key]);
    }
    expect(reread(after)).toEqual(after);
  });

  it("changes only the one task or habit it is about, and keeps the older sessions", () => {
    const others = <T extends { id: string }>(entries: readonly T[], id: string) => entries.filter((entry) => entry.id !== id);
    const lists = (data: AlmanacData): [readonly Task[], readonly Habit[]] => [others(data.tasks, cards), others(data.habits, run)];
    for (const after of [toggleTask(full, cards, today), removeTask(full, cards), moveTask(full, cards, day("2026-12-24"), today), toggleHabitDay(full, run, today), removeHabit(full, run)]) {
      expect(lists(after)).toEqual(lists(full));
    }
    const kept: readonly Session[] = finish(running, now, today).sessions.slice(0, -1);
    expect(kept).toEqual(full.sessions);
    expect(moveTask(full, "tree" as TaskId, today, today).tasks.find(({ id }) => id === "tree")?.time).toBe("07:00");
  });

  it("a timer on a repeat reads as idle with no task, and the timer's buttons leave it as it is", () => {
    expect(focusOf(full)).toEqual({ kind: "idle", task: null });
    for (const act of [(data: AlmanacData) => complete(data, now), (data: AlmanacData) => start(data, now), (data: AlmanacData) => pause(data, now), (data: AlmanacData) => reset(data, now), (data: AlmanacData) => finish(data, now, today), (data: AlmanacData) => choose(data, null)]) {
      expect(act(full)).toBe(full);
    }
  });

  it("a task and a repeat with the same id are not mixed up", () => {
    const clash: AlmanacData = { ...full, timer: { kind: "running", task: { ...repeat, id: "cards" as RepeatId }, startedAtMs: now, bankedMs: 0 } };
    expect(focusOf(clash)).toEqual({ kind: "idle", task: null });
    expect(tickTask(clash, cards, now, today).timer).toEqual(clash.timer);
  });

  it("a session of a repeat counts in the totals", () => {
    const data: AlmanacData = { ...full, sessions: [{ task: repeat, endedAtMs: now, minutes: 14 }] };
    expect(todaySummary(data, today)).toBe("1 session today, 14 min");
    expect(focusWeek(data, today).minutes).toBe(14);
  });
});
