import { describe, expect, it } from "vitest";
import { emptyData, type AlmanacData, type Habit, type HabitId } from "../src/domain/data";
import type { SofiaDate } from "../src/domain/dates";
import { addHabit, habitDays, habitStanding, removeHabit, streak, toggleHabitDay, weeksBefore } from "../src/domain/habits";

const day = (value: string) => value as SofiaDate;
const id = (value: string) => value as HabitId;
const today = day("2026-12-21");
const habit = (...doneDays: string[]): Habit => ({ id: id("run"), name: "Run", doneDays: doneDays.map(day) });
const withHabits = (...habits: Habit[]): AlmanacData => ({ ...emptyData, habits });

describe("streak", () => {
  it("counts back from today when today is done", () => {
    expect(streak(habit("2026-12-19", "2026-12-20", "2026-12-21"), today)).toBe(3);
  });

  it("counts back from yesterday when today is not done", () => {
    expect(streak(habit("2026-12-19", "2026-12-20"), today)).toBe(2);
  });

  it("is 0 when neither today nor yesterday is done", () => {
    expect(streak(habit("2026-12-18", "2026-12-19"), today)).toBe(0);
  });

  it("is 0 with no done days", () => {
    expect(streak(habit(), today)).toBe(0);
  });

  it("counts every day across a month end", () => {
    expect(streak(habit("2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"), day("2027-01-02"))).toBe(4);
  });

  it("stops at a gap", () => {
    expect(streak(habit("2026-12-17", "2026-12-19", "2026-12-20", "2026-12-21"), today)).toBe(3);
  });
});

describe("toggleHabitDay", () => {
  it("toggling a day twice leaves doneDays as it was", () => {
    const data = withHabits(habit("2026-12-19", "2026-12-21"));
    const twice = toggleHabitDay(toggleHabitDay(data, id("run"), day("2026-12-20")), id("run"), day("2026-12-20"));
    expect(twice.habits[0].doneDays).toEqual(data.habits[0].doneDays);
  });

  it("inserts a day in sorted order and removes it when present", () => {
    const data = withHabits(habit("2026-12-19", "2026-12-21"));
    const added = toggleHabitDay(data, id("run"), day("2026-12-20"));
    expect(added.habits[0].doneDays).toEqual(["2026-12-19", "2026-12-20", "2026-12-21"]);
    expect(toggleHabitDay(added, id("run"), day("2026-12-19")).habits[0].doneDays).toEqual(["2026-12-20", "2026-12-21"]);
  });

  it("keeps days older than the window and leaves other habits alone", () => {
    const other: Habit = { id: id("read"), name: "Read", doneDays: [day("2026-12-01")] };
    const data = withHabits(habit("2026-01-01"), other);
    const next = toggleHabitDay(data, id("run"), today);
    expect(next.habits[0].doneDays).toEqual(["2026-01-01", "2026-12-21"]);
    expect(next.habits[1]).toBe(other);
  });
});

describe("addHabit and removeHabit", () => {
  it("adds a trimmed name with no done days", () => {
    expect(addHabit(emptyData, "  Run  ", id("a")).habits).toEqual([{ id: "a", name: "Run", doneDays: [] }]);
  });

  it("adds nothing for an empty or blank name", () => {
    expect(addHabit(emptyData, "", id("a"))).toBe(emptyData);
    expect(addHabit(emptyData, "   ", id("a"))).toBe(emptyData);
  });

  it("removes only the habit with that id", () => {
    const data = withHabits(habit(), { id: id("read"), name: "Read", doneDays: [] });
    expect(removeHabit(data, id("run")).habits.map(({ name }) => name)).toEqual(["Read"]);
  });
});

describe("habitDays", () => {
  it("is 28 days, oldest first, ending today", () => {
    const days = habitDays(today);
    expect(days).toHaveLength(28);
    expect(days[0]).toBe("2026-11-24");
    expect(days[27]).toBe(today);
  });
});

describe("weeksBefore", () => {
  it("is the seven days before today, then the three weeks before that, each oldest first", () => {
    const weeks = weeksBefore(today);
    expect(weeks.map((week) => [week[0], week[6]])).toEqual([
      ["2026-12-14", "2026-12-20"],
      ["2026-12-07", "2026-12-13"],
      ["2026-11-30", "2026-12-06"],
      ["2026-11-23", "2026-11-29"],
    ]);
    expect(new Set(weeks.flat()).size).toBe(28);
  });
});

describe("habitStanding", () => {
  it.each([
    ["3 days in a row", ["2026-12-19", "2026-12-20", "2026-12-21"]],
    ["Started today", ["2026-12-21"]],
    ["Started again today", ["2026-12-19", "2026-12-21"]],
    ["Tick today to make it 3 days", ["2026-12-19", "2026-12-20"]],
    ["Tick today to make it 2 days", ["2026-12-01", "2026-12-20"]],
    ["Last done 2 days ago", ["2026-12-19"]],
    ["Last done 51 days ago", ["2026-10-31"]],
    ["Not started yet", []],
  ])("reads %s", (text, doneDays) => {
    expect(habitStanding(habit(...doneDays), today)).toBe(text);
  });

  it("leaves out a day after today", () => {
    expect(habitStanding(habit("2026-12-18", "2026-12-22"), today)).toBe("Last done 3 days ago");
    expect(habitStanding(habit("2026-12-21", "2026-12-22"), today)).toBe("Started today");
  });
});

describe("actions that change nothing return the same data", () => {
  const data = withHabits(habit("2026-12-20"));

  it("addHabit with a blank name", () => {
    expect(addHabit(data, "   ", id("a"))).toBe(data);
  });

  it("removeHabit for a missing habit", () => {
    expect(removeHabit(data, id("missing"))).toBe(data);
  });

  it("toggleHabitDay for a missing habit", () => {
    expect(toggleHabitDay(data, id("missing"), today)).toBe(data);
  });
});
