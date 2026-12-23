import { describe, expect, it } from "vitest";
import { emptyData, type AlmanacData, type Session, type TaskId, type TaskRef } from "../src/domain/data";
import type { Day } from "../src/domain/dates";
import { durationText, focusWeek, isFresh, liveSpan, mapHours } from "../src/domain/focusWeek";

const day = (value: string) => value as Day;
const id = (value: string) => value as TaskId;
const ref = (value: string): TaskRef => ({ kind: "task", id: id(value) });
const today = day("2026-12-21");
const at = (text: string) => Date.parse(`${text}:00+02:00`);
const session = (ended: string, minutes: number, taskId = "cards"): Session => ({ task: ref(taskId), endedAtMs: at(ended), minutes });
const task = (name: string, title: string) => ({ id: id(name), title, day: today, time: null, done: false });
const withSessions = (...sessions: Session[]): AlmanacData => ({ ...emptyData, tasks: [task("cards", "Send cards"), task("report", "Write the report"), task("cards-2", "Send cards")], sessions });
const plain = (text: string) => text.replaceAll("\u00a0", " ");

describe("focusWeek", () => {
  it("totals each day and the seven days that end today, and leaves out the day before them", () => {
    const week = focusWeek(withSessions(session("2026-12-14T23:50", 25), session("2026-12-15T09:00", 20), session("2026-12-21T09:00", 25), session("2026-12-21T10:00", 12)), today);
    expect(week.days.map(({ day: date, minutes }) => [date, minutes])).toEqual([
      ["2026-12-15", 20],
      ["2026-12-16", 0],
      ["2026-12-17", 0],
      ["2026-12-18", 0],
      ["2026-12-19", 0],
      ["2026-12-20", 0],
      ["2026-12-21", 37],
    ]);
    expect(week.minutes).toBe(57);
  });

  it("adds up the time per task title, longest first, with deleted tasks together", () => {
    const week = focusWeek(
      withSessions(session("2026-12-14T12:00", 25, "report"), session("2026-12-18T09:00", 10, "report"), session("2026-12-19T09:00", 9, "gone"), session("2026-12-20T09:00", 25), session("2026-12-21T09:00", 20, "cards-2"), session("2026-12-21T11:00", 8, "gone-too")),
      today,
    );
    expect(week.tasks).toEqual([
      { title: "Send cards", minutes: 45 },
      { title: "Deleted task", minutes: 17 },
      { title: "Write the report", minutes: 10 },
    ]);
    expect(week.minutes).toBe(72);
  });

  it("places a session on the Sofia clock of its day", () => {
    const [block] = focusWeek(withSessions(session("2026-12-21T09:30", 25)), today).days[6].blocks;
    expect(block).toMatchObject({ title: "Send cards", startMin: 9 * 60 + 5, endMin: 9 * 60 + 30 });
  });

  it("a session across midnight counts whole for the day it ended on, and its block starts at midnight", () => {
    const week = focusWeek(withSessions(session("2026-12-21T00:10", 25)), today);
    expect(week.days[5].blocks).toEqual([]);
    expect(week.days[6].minutes).toBe(25);
    expect(week.days[6].blocks[0]).toMatchObject({ startMin: 0, endMin: 10 });
  });
});

describe("focusWeek in another city", () => {
  it("moves a session to that city's day and hour and leaves the session as it was", () => {
    const sofia = withSessions(session("2026-12-21T22:00", 25));
    const tokyo: AlmanacData = { ...sofia, city: { ...sofia.city, name: "Tokyo", timeZone: "Asia/Tokyo" } };
    expect(focusWeek(sofia, today).days[6].blocks[0]).toMatchObject({ startMin: 21 * 60 + 35, endMin: 22 * 60 });
    expect(focusWeek(tokyo, day("2026-12-22")).days[6].blocks[0]).toMatchObject({ endedAtMs: at("2026-12-21T22:00"), startMin: 4 * 60 + 35, endMin: 5 * 60 });
    expect(liveSpan({ kind: "paused", task: ref("cards"), bankedMs: 3 * 60_000 }, at("2026-12-21T22:00"), "Asia/Tokyo")).toEqual({ startMin: 4 * 60 + 57, endMin: 5 * 60 });
  });
});

describe("liveSpan", () => {
  const now = at("2026-12-21T09:20");

  it("ends now and is as long as the time on the timer, running or paused", () => {
    expect(liveSpan({ kind: "running", task: ref("cards"), startedAtMs: now - 5 * 60_000, bankedMs: 3 * 60_000 }, now, "Europe/Sofia")).toEqual({ startMin: 9 * 60 + 12, endMin: 9 * 60 + 20 });
    expect(liveSpan({ kind: "paused", task: ref("cards"), bankedMs: 3 * 60_000 }, now, "Europe/Sofia")).toEqual({ startMin: 9 * 60 + 17, endMin: 9 * 60 + 20 });
  });

  it("starts at midnight when the session began the day before, and is null while idle", () => {
    const night = at("2026-12-21T00:05");
    expect(liveSpan({ kind: "running", task: ref("cards"), startedAtMs: night - 20 * 60_000, bankedMs: 0 }, night, "Europe/Sofia")).toEqual({ startMin: 0, endMin: 5 });
    expect(liveSpan({ kind: "idle", task: null }, now, "Europe/Sofia")).toBeNull();
  });
});

describe("mapHours", () => {
  const days = (...sessions: Session[]) => focusWeek(withSessions(...sessions), today).days;

  it.each([
    ["8 to 18 with nothing outside it", [], 12 * 60, 8, 18],
    ["earlier for an early session on any day", [session("2026-12-17T06:40", 25)], 12 * 60, 6, 18],
    ["later for a late session on any day", [session("2026-12-17T21:10", 25)], 12 * 60, 8, 22],
    ["around now in the evening", [], 19 * 60 + 40, 8, 21],
    ["not before midnight", [], 10, 0, 18],
    ["not after midnight", [], 23 * 60 + 50, 8, 24],
  ])("is %s", (_, sessions, nowMin, from, to) => {
    expect(mapHours(days(...sessions), nowMin)).toEqual({ from, to });
  });
});

describe("isFresh", () => {
  it("holds for the first minute after the end", () => {
    const ended = session("2026-12-21T09:00", 25);
    expect(isFresh(ended, ended.endedAtMs)).toBe(true);
    expect(isFresh(ended, ended.endedAtMs + 59_999)).toBe(true);
    expect(isFresh(ended, ended.endedAtMs + 60_000)).toBe(false);
  });
});

describe("durationText", () => {
  it.each([
    [0, "0 min"],
    [59, "59 min"],
    [60, "1 h"],
    [89, "1 h 29 min"],
    [120, "2 h"],
  ])("%i minutes reads %s", (minutes, text) => {
    expect(plain(durationText(minutes))).toBe(text);
  });
});
