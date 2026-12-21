import { describe, expect, it } from "vitest";
import { parseData, type AlmanacData, type Task, type TaskId } from "../src/domain/data";
import type { SofiaDate } from "../src/domain/dates";
import { choose, complete, elapsedMs, finish, focusOf, pause, pickable, remainingMs, remainingText, reset, sessionMs, start, todaySummary } from "../src/domain/focus";

const min = 60_000;
const day = (value: string) => value as SofiaDate;
const id = (value: string) => value as TaskId;
const today = day("2026-12-21");
const t0 = Date.parse("2026-12-21T09:00:00+02:00");
const task = (name: string, on: string, done = false): Task => ({ id: id(name), title: name, day: day(on), done });
const cards = task("cards", "2026-12-21");
const base = (...tasks: Task[]): AlmanacData => ({ version: 1, tasks, habits: [], timer: { kind: "idle", taskId: null }, sessions: [] });
const idleOn = (data: AlmanacData, name = "cards") => choose(data, id(name));
const left = (data: AlmanacData, now: number) => remainingText(remainingMs(data.timer, now));

describe("the timer state machine", () => {
  it("start, pause at 10 minutes, wait an hour, start again, 5 more minutes leaves 10 minutes", () => {
    let data = start(idleOn(base(cards)), t0);
    data = pause(data, t0 + 10 * min);
    expect(data.timer).toEqual({ kind: "paused", taskId: "cards", bankedMs: 10 * min });
    data = start(data, t0 + 70 * min);
    expect(left(data, t0 + 75 * min)).toBe("10:00");
    expect(remainingMs(data.timer, t0 + 75 * min)).toBe(10 * min);
  });

  it("a running state that goes through JSON still has 7 minutes left after 3 more minutes", () => {
    let data = pause(start(idleOn(base(cards)), t0), t0 + 15 * min);
    data = start(data, t0 + 20 * min);
    const parsed = parseData(JSON.parse(JSON.stringify(data)))!;
    expect(parsed).toEqual(data);
    expect(remainingMs(parsed.timer, t0 + 23 * min)).toBe(7 * min);
    expect(remainingText(remainingMs(parsed.timer, t0 + 23 * min))).toBe("07:00");
  });

  it("completion at 25 minutes records one session that ended at the right time", () => {
    const data = start(idleOn(base(cards)), t0);
    const done = complete(data, t0 + 26 * min);
    expect(done.sessions).toEqual([{ taskId: "cards", endedAtMs: t0 + 25 * min, minutes: 25 }]);
    expect(done.timer).toEqual({ kind: "idle", taskId: "cards" });
  });

  it("the end time allows for banked time", () => {
    let data = pause(start(idleOn(base(cards)), t0), t0 + 10 * min);
    data = start(data, t0 + 60 * min);
    const done = complete(data, t0 + 90 * min);
    expect(done.sessions).toEqual([{ taskId: "cards", endedAtMs: t0 + 75 * min, minutes: 25 }]);
  });

  it("applying completion twice still gives one session, and the second call returns the same data", () => {
    const once = complete(start(idleOn(base(cards)), t0), t0 + 30 * min);
    const twice = complete(once, t0 + 31 * min);
    expect(twice).toBe(once);
    expect(twice.sessions).toHaveLength(1);
  });

  it("completion before 25 minutes returns the data itself", () => {
    const data = start(idleOn(base(cards)), t0);
    expect(complete(data, t0 + 25 * min - 1)).toBe(data);
    expect(complete(base(cards), t0)).toEqual(base(cards));
  });

  it("pause after 25:00 records the full session", () => {
    const data = pause(start(idleOn(base(cards)), t0), t0 + 27 * min);
    expect(data.sessions).toEqual([{ taskId: "cards", endedAtMs: t0 + 25 * min, minutes: 25 }]);
    expect(data.timer.kind).toBe("idle");
  });

  it("finish at 12 minutes 40 seconds records 12 minutes and ticks the task", () => {
    const now = t0 + 12 * min + 40_000;
    const data = finish(start(idleOn(base(cards)), t0), now, today);
    expect(data.sessions).toEqual([{ taskId: "cards", endedAtMs: now, minutes: 12 }]);
    expect(data.tasks[0].done).toBe(true);
    expect(data.timer).toEqual({ kind: "idle", taskId: null });
  });

  it("finish at 30 seconds records nothing and ticks the task", () => {
    const data = finish(start(idleOn(base(cards)), t0), t0 + 30_000, today);
    expect(data.sessions).toEqual([]);
    expect(data.tasks[0].done).toBe(true);
    expect(data.timer).toEqual({ kind: "idle", taskId: null });
  });

  it("finish moves a carried-over task to today, and keeps an already done task done", () => {
    const old = task("old", "2026-12-19");
    const moved = finish(start(idleOn(base(old), "old"), t0), t0 + 2 * min, today);
    expect(moved.tasks[0]).toEqual({ id: "old", title: "old", day: "2026-12-21", done: true });
    const finished = task("fin", "2026-12-21", true);
    expect(finish(idleOn(base(finished), "fin"), t0, today).tasks[0].done).toBe(true);
  });

  it("finish with no task chosen changes nothing", () => {
    const data = base(cards);
    expect(finish(data, t0, today)).toBe(data);
  });

  it("reset goes idle on the same task and records nothing", () => {
    const data = reset(start(idleOn(base(cards)), t0), t0 + 3 * min);
    expect(data.timer).toEqual({ kind: "idle", taskId: "cards" });
    expect(data.sessions).toEqual([]);
    expect(data.tasks[0].done).toBe(false);
    expect(remainingText(remainingMs(data.timer, t0 + 4 * min))).toBe("25:00");
  });

  it("choose works only while idle, and only for a task that exists", () => {
    const running = start(idleOn(base(cards, task("other", "2026-12-22"))), t0);
    expect(choose(running, id("other"))).toBe(running);
    const idle = base(cards);
    expect(choose(idle, id("missing"))).toBe(idle);
    expect(choose(idleOn(idle), null).timer).toEqual({ kind: "idle", taskId: null });
  });

  it("start does nothing with no task, and nothing when already running", () => {
    const none = base(cards);
    expect(start(none, t0)).toBe(none);
    const running = start(idleOn(none), t0);
    expect(start(running, t0 + min)).toBe(running);
  });

  it("elapsed time is the banked time plus the time since the start", () => {
    expect(elapsedMs({ kind: "idle", taskId: null }, t0)).toBe(0);
    expect(elapsedMs({ kind: "paused", taskId: id("a"), bankedMs: 5 }, t0)).toBe(5);
    expect(elapsedMs({ kind: "running", taskId: id("a"), startedAtMs: t0, bankedMs: 5 }, t0 + 10)).toBe(15);
  });
});

describe("a deleted task", () => {
  it("reads as idle with no task and records no session", () => {
    const running = start(idleOn(base(cards)), t0);
    const gone: AlmanacData = { ...running, tasks: [] };
    expect(focusOf(gone)).toEqual({ kind: "idle", taskId: null });
    expect(complete(gone, t0 + 40 * min)).toBe(gone);
    expect(pause(gone, t0 + 10 * min)).toBe(gone);
    expect(finish(gone, t0 + 10 * min, today)).toBe(gone);
    expect(gone.sessions).toEqual([]);
  });

  it("lets another task be chosen", () => {
    const gone: AlmanacData = { ...start(idleOn(base(cards)), t0), tasks: [task("next", "2026-12-21")] };
    expect(choose(gone, id("next")).timer).toEqual({ kind: "idle", taskId: "next" });
  });
});

describe("remainingText", () => {
  it("shows 25:00 for a full session and rounds up to the whole second", () => {
    expect(remainingText(sessionMs)).toBe("25:00");
    expect(remainingText(sessionMs - 1)).toBe("25:00");
    expect(remainingText(sessionMs - 1001)).toBe("24:59");
    expect(remainingText(18 * min + 41_001)).toBe("18:42");
    expect(remainingText(1)).toBe("00:01");
    expect(remainingText(0)).toBe("00:00");
    expect(remainingText(-5000)).toBe("00:00");
  });
});

describe("pickable", () => {
  it("lists unfinished tasks up to six days ahead, carried-over ones included", () => {
    const data = base(task("carried", "2026-12-19"), task("done", "2026-12-21", true), task("today", "2026-12-21"), task("last", "2026-12-27"), task("far", "2026-12-28"));
    expect(pickable(data, today).map((entry) => entry.id)).toEqual(["carried", "today", "last"]);
  });
});

describe("todaySummary", () => {
  const session = (endedAtMs: number, minutes: number) => ({ taskId: id("cards"), endedAtMs, minutes });
  it("reads No sessions today, one session, and two sessions", () => {
    const at = (text: string) => Date.parse(text);
    expect(todaySummary(base(), today)).toBe("No sessions today");
    const one = { ...base(), sessions: [session(at("2026-12-21T08:00:00+02:00"), 25)] };
    expect(todaySummary(one, today)).toBe("1 session today, 25 min");
    const two = { ...one, sessions: [...one.sessions, session(at("2026-12-21T09:30:00+02:00"), 12)] };
    expect(todaySummary(two, today)).toBe("2 sessions today, 37 min");
  });

  it("counts a session that ended at 23:50 on 20 December for 20 December, not 21", () => {
    const data = { ...base(), sessions: [session(Date.parse("2026-12-20T23:50:00+02:00"), 25)] };
    expect(todaySummary(data, day("2026-12-20"))).toBe("1 session today, 25 min");
    expect(todaySummary(data, today)).toBe("No sessions today");
  });

  it("counts a session that ended at 00:30 on 21 December for 21 December, not 20", () => {
    const data = { ...base(), sessions: [session(Date.parse("2026-12-21T00:30:00+02:00"), 25)] };
    expect(todaySummary(data, today)).toBe("1 session today, 25 min");
    expect(todaySummary(data, day("2026-12-20"))).toBe("No sessions today");
  });
});
