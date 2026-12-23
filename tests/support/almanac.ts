import type { Locator, Page } from "@playwright/test";
import type { AlmanacData } from "../../src/domain/data";

export const days = {
  Mon: { name: "Monday 21 December", short: "Mon 21", iso: "2026-12-21" },
  Tue: { name: "Tuesday 22 December", short: "Tue 22", iso: "2026-12-22" },
  Thu: { name: "Thursday 24 December", short: "Thu 24", iso: "2026-12-24" },
  Sat: { name: "Saturday 26 December", short: "Sat 26", iso: "2026-12-26" },
} as const;

export type Weekday = keyof typeof days;

export const tasksIn = (page: Page, weekday: Weekday) => page.getByRole("list", { name: `Tasks, ${days[weekday].name}` }).getByRole("listitem");
export const addField = (page: Page, weekday: Weekday) => page.getByRole("textbox", { name: `Add a task, ${days[weekday].name}` });
export const column = (page: Page, weekday: Weekday): Locator => page.locator("li.day", { has: page.getByRole("heading", { name: days[weekday].short }) });

export const savedText = (page: Page) => page.evaluate(() => localStorage.getItem("almanac.v2"));
export const mvpText = (page: Page) => page.evaluate(() => localStorage.getItem("almanac"));

export async function stored(page: Page): Promise<AlmanacData> {
  return JSON.parse((await savedText(page))!);
}

export const storedTasks = async (page: Page) => (await stored(page)).tasks.map(({ title, day, done }) => ({ title, day, done }));

/** Saved data in the MVP format, so a test that starts with it also runs the migration. */
export type MvpData = {
  version: 1;
  tasks: { id: string; title: string; day: string; done: boolean }[];
  habits: { id: string; name: string; doneDays: string[] }[];
  timer: { kind: "idle"; taskId: string | null } | { kind: "running"; taskId: string; startedAtMs: number; bankedMs: number } | { kind: "paused"; taskId: string; bankedMs: number };
  sessions: { taskId: string; endedAtMs: number; minutes: number }[];
};

export function savedWith(tasks: { title: string; day: string; done?: boolean }[]): MvpData {
  return {
    version: 1,
    tasks: tasks.map((task, index) => ({ id: `seed-${index}`, title: task.title, day: task.day, done: task.done ?? false })),
    habits: [],
    timer: { kind: "idle", taskId: null },
    sessions: [],
  };
}
