import { describe, expect, it } from "vitest";
import { emptyData, parseData, parseDataText, type AlmanacData } from "../src/domain/data";

const full = {
  version: 1,
  tasks: [
    { id: "t1", title: "Buy the tree", day: "2026-12-22", done: false },
    { id: "t2", title: "Wrap presents", day: "2026-12-19", done: true },
  ],
  habits: [{ id: "h1", name: "Run", doneDays: ["2026-12-20", "2026-12-21"] }],
  timer: { kind: "running", taskId: "t1", startedAtMs: 1_766_300_000_000, bankedMs: 60_000 },
  sessions: [{ taskId: "t2", endedAtMs: 1_766_200_000_000, minutes: 25 }],
} as unknown as AlmanacData;

describe("parseData", () => {
  it("accepts emptyData and a full example", () => {
    expect(parseData(emptyData)).toEqual(emptyData);
    expect(parseData(full)).toEqual(full);
  });

  it("accepts each timer kind", () => {
    for (const timer of [
      { kind: "idle", taskId: null },
      { kind: "idle", taskId: "t1" },
      { kind: "paused", taskId: "t1", bankedMs: 5 },
    ]) {
      expect(parseData({ ...full, timer })).toEqual({ ...full, timer });
    }
  });

  it("rejects a wrong version", () => {
    expect(parseData({ ...full, version: 2 })).toBeUndefined();
    expect(parseData({ ...full, version: undefined })).toBeUndefined();
  });

  it("rejects a task with no id", () => {
    const { id: _id, ...noId } = full.tasks[0];
    expect(parseData({ ...full, tasks: [noId] })).toBeUndefined();
    expect(parseData({ ...full, tasks: [{ ...full.tasks[0], id: "" }] })).toBeUndefined();
  });

  it("rejects values that are not objects", () => {
    for (const value of [null, undefined, "text", 3, true, [], [full]]) expect(parseData(value)).toBeUndefined();
  });

  it("rejects a task with a bad day, title or done flag", () => {
    for (const bad of [{ day: "tomorrow" }, { title: 4 }, { done: "yes" }]) {
      expect(parseData({ ...full, tasks: [{ ...full.tasks[0], ...bad }] })).toBeUndefined();
    }
  });

  it("rejects missing or malformed sections", () => {
    expect(parseData({ ...full, tasks: undefined })).toBeUndefined();
    expect(parseData({ ...full, timer: { kind: "running", taskId: "t1" } })).toBeUndefined();
    expect(parseData({ ...full, sessions: [{ taskId: "t1" }] })).toBeUndefined();
    expect(parseData({ ...full, habits: [{ id: "h1", name: "Run", doneDays: ["x"] }] })).toBeUndefined();
  });

  it("round-trips through JSON", () => {
    for (const value of [emptyData, full]) expect(parseData(JSON.parse(JSON.stringify(value)))).toEqual(value);
  });
});

describe("parseDataText", () => {
  it("parses saved text and rejects text that is not JSON", () => {
    expect(parseDataText(JSON.stringify(full))).toEqual(full);
    expect(parseDataText("{not json")).toBeUndefined();
    expect(parseDataText("")).toBeUndefined();
  });
});
