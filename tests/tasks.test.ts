import { describe, expect, it } from "vitest";
import { emptyData, type AlmanacData, type Task, type TaskId } from "../src/domain/data";
import { weekFrom, type Day } from "../src/domain/dates";
import { addTask, columnTasks, moveTask, removeTask, toggleTask } from "../src/domain/tasks";

const day = (value: string) => value as Day;
const id = (value: string) => value as TaskId;
const today = day("2026-12-21");
const task = (value: string, on: string, done = false): Task => ({ id: id(value), title: value, day: day(on), time: null, done });
const withTasks = (...tasks: Task[]): AlmanacData => ({ ...emptyData, tasks });
const titles = (data: AlmanacData, on: string) => columnTasks(data, day(on), today).map(({ task: { title }, carried }) => (carried ? `${title} (carried)` : title));

describe("columnTasks", () => {
  it("shows an unfinished task from a past day in today's column as carried over", () => {
    const data = withTasks(task("late", "2026-12-19"));
    expect(titles(data, "2026-12-21")).toEqual(["late (carried)"]);
    expect(data.tasks[0].day).toBe("2026-12-19");
  });

  it("shows a done task from a past day nowhere", () => {
    const data = withTasks(task("old", "2026-12-19", true));
    for (const on of weekFrom(today)) expect(columnTasks(data, on, today)).toEqual([]);
  });

  it("puts carried tasks before today's own, and keeps future tasks on their day", () => {
    const data = withTasks(task("own", "2026-12-21"), task("late", "2026-12-20"), task("later", "2026-12-23"), task("doneToday", "2026-12-21", true));
    expect(titles(data, "2026-12-21")).toEqual(["late (carried)", "own", "doneToday"]);
    expect(titles(data, "2026-12-23")).toEqual(["later"]);
    expect(titles(data, "2026-12-22")).toEqual([]);
  });
});

describe("toggleTask", () => {
  it("ticking a carried-over task sets its day to today and done to true", () => {
    const next = toggleTask(withTasks(task("late", "2026-12-19")), id("late"), today);
    expect(next.tasks).toEqual([{ id: "late", title: "late", day: "2026-12-21", time: null, done: true }]);
    expect(titles(next, "2026-12-21")).toEqual(["late"]);
  });

  it("ticking a task on a later day keeps its day", () => {
    expect(toggleTask(withTasks(task("a", "2026-12-24")), id("a"), today).tasks[0]).toMatchObject({ day: "2026-12-24", done: true });
  });

  it("unticking only clears done", () => {
    expect(toggleTask(withTasks(task("a", "2026-12-21", true)), id("a"), today).tasks[0]).toEqual(task("a", "2026-12-21"));
  });
});

describe("addTask, moveTask, removeTask", () => {
  it("adds a trimmed unfinished task on the day", () => {
    expect(addTask(emptyData, "  Buy the tree ", day("2026-12-22"), id("n1")).tasks).toEqual([{ id: "n1", title: "Buy the tree", day: "2026-12-22", time: null, done: false }]);
  });

  it("adds nothing for an empty or whitespace title", () => {
    expect(addTask(emptyData, "", today, id("n1"))).toBe(emptyData);
    expect(addTask(emptyData, " \t ", today, id("n1"))).toBe(emptyData);
  });

  it("moving sets day and leaves done alone", () => {
    expect(moveTask(withTasks(task("a", "2026-12-22", true), task("b", "2026-12-22")), id("a"), day("2026-12-24"), today).tasks).toEqual([
      task("a", "2026-12-24", true),
      task("b", "2026-12-22"),
    ]);
  });

  it("moving a carried-over task to a later day sets its day", () => {
    expect(moveTask(withTasks(task("late", "2026-12-19")), id("late"), day("2026-12-23"), today).tasks).toEqual([task("late", "2026-12-23")]);
  });

  it("removes only the named task and leaves the rest of the data alone", () => {
    const data = { ...withTasks(task("a", "2026-12-22"), task("b", "2026-12-22")), habits: [{ id: "h" as never, name: "Run", doneDays: [] }] };
    const next = removeTask(data, id("a"));
    expect(next.tasks).toEqual([task("b", "2026-12-22")]);
    expect(next.habits).toBe(data.habits);
  });
});

describe("actions that change nothing return the same data", () => {
  const data = withTasks(task("late", "2026-12-19"), task("a", "2026-12-22"), task("fin", "2026-12-23", true));

  it("addTask with a blank title", () => {
    expect(addTask(data, " \t ", today, id("n1"))).toBe(data);
  });

  it("toggleTask for a missing task", () => {
    expect(toggleTask(data, id("missing"), today)).toBe(data);
  });

  it("removeTask for a missing task", () => {
    expect(removeTask(data, id("missing"))).toBe(data);
  });

  it("moveTask to the day the task is on", () => {
    expect(moveTask(data, id("a"), day("2026-12-22"), today)).toBe(data);
    expect(moveTask(data, id("fin"), day("2026-12-23"), today)).toBe(data);
  });

  it("moveTask of a carried-over task to today, which keeps its saved day", () => {
    expect(moveTask(data, id("late"), today, today)).toBe(data);
    expect(data.tasks[0].day).toBe("2026-12-19");
  });

  it("moveTask for a missing task", () => {
    expect(moveTask(data, id("missing"), today, today)).toBe(data);
  });
});
