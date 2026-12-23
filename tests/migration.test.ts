import { describe, expect, it } from "vitest";
import { emptyData, parseDataText, type AlmanacData } from "../src/domain/data";
import { migrateText } from "../src/domain/dataV1";
import { savedPreset } from "./support/stub-apis.mjs";
import type { MvpData } from "./support/almanac";

const mvp = savedPreset("mvp-full") as MvpData;
const text = JSON.stringify(mvp);
const migrate = (value: unknown) => migrateText(JSON.stringify(value));
const ref = (id: string) => ({ kind: "task", id });

describe("migrateText", () => {
  it("moves all of mvp-full to the new format", () => {
    expect(migrateText(text)).toEqual({
      version: 2,
      tasks: [
        { id: "carried", title: "Reply to Aunt Maria", day: "2026-12-19", time: null, done: false },
        { id: "past-done", title: "Return the library books", day: "2026-12-19", time: null, done: true },
        { id: "cards", title: "Send Christmas cards", day: "2026-12-21", time: null, done: false },
        { id: "bill", title: "Pay the electricity bill", day: "2026-12-21", time: null, done: true },
        { id: "tree", title: "Buy the tree", day: "2026-12-22", time: null, done: false },
        { id: "cake", title: "Bring the cake to grandmother", day: "2026-12-26", time: null, done: false },
      ],
      repeats: [],
      habits: [
        { id: "run", name: "Run", doneDays: ["2026-11-01", "2026-12-19", "2026-12-20", "2026-12-21"] },
        { id: "read", name: "Read", doneDays: ["2026-12-18"] },
        { id: "stretch", name: "Stretch", doneDays: [] },
      ],
      timer: { kind: "running", task: ref("cards"), startedAtMs: Date.parse("2026-12-21T08:55:00+02:00"), bankedMs: 120_000 },
      sessions: [
        { task: ref("past-done"), endedAtMs: Date.parse("2026-12-19T18:00:00+02:00"), minutes: 25 },
        { task: ref("deleted-long-ago"), endedAtMs: Date.parse("2026-12-20T11:30:00+02:00"), minutes: 12 },
        { task: ref("cards"), endedAtMs: Date.parse("2026-12-21T08:25:00+02:00"), minutes: 25 },
        { task: ref("bill"), endedAtMs: Date.parse("2026-12-21T08:45:00+02:00"), minutes: 7 },
      ],
      city: { name: "Sofia", region: null, country: "Bulgaria", countryCode: "BG", latitude: 42.6977, longitude: 23.3219, timeZone: "Europe/Sofia" },
      settings: { sessionSignal: true },
    });
  });

  it("gives the same text twice, and the parser reads that text back unchanged", () => {
    const first = JSON.stringify(migrateText(text));
    expect(JSON.stringify(migrateText(text))).toBe(first);
    expect(JSON.stringify(parseDataText(first))).toBe(first);
  });

  it("moves each kind of timer", () => {
    const timerOf = (timer: MvpData["timer"]) => migrate({ ...mvp, timer })?.timer;
    expect(timerOf({ kind: "idle", taskId: null })).toEqual({ kind: "idle", task: null });
    expect(timerOf({ kind: "idle", taskId: "cards" })).toEqual({ kind: "idle", task: ref("cards") });
    expect(timerOf({ kind: "paused", taskId: "cards", bankedMs: 5 })).toEqual({ kind: "paused", task: ref("cards"), bankedMs: 5 });
    expect(timerOf({ kind: "running", taskId: "gone", startedAtMs: 7, bankedMs: -5 })).toEqual({ kind: "running", task: ref("gone"), startedAtMs: 7, bankedMs: -5 });
  });

  it("moves the MVP's empty data to emptyData", () => {
    const empty: MvpData = { version: 1, tasks: [], habits: [], timer: { kind: "idle", taskId: null }, sessions: [] };
    expect(migrate(empty)).toEqual(emptyData satisfies AlmanacData);
  });

  it("returns undefined for text that is not valid MVP data", () => {
    expect(migrateText("{not json")).toBeUndefined();
    for (const value of [null, 3, "text", [], [mvp], savedPreset("v2-full")]) expect(migrate(value)).toBeUndefined();
    for (const key of Object.keys(mvp)) expect(migrate({ ...mvp, [key]: undefined }), key).toBeUndefined();
    for (const bad of [{ tasks: [null] }, { tasks: {} }, { habits: [{ id: "run" }] }, { timer: { kind: "running", taskId: null, startedAtMs: 1, bankedMs: 0 } }, { sessions: [{ taskId: "cards" }] }]) {
      expect(migrate({ ...mvp, ...bad })).toBeUndefined();
    }
  });
});
