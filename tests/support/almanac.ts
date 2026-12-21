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

export async function stored(page: Page): Promise<AlmanacData> {
  return page.evaluate(() => JSON.parse(localStorage.getItem("almanac")!));
}

export const storedTasks = async (page: Page) => (await stored(page)).tasks.map(({ title, day, done }) => ({ title, day, done }));

export function savedWith(tasks: { title: string; day: string; done?: boolean }[]): AlmanacData {
  return {
    version: 1,
    tasks: tasks.map((task, index) => ({ id: `seed-${index}`, title: task.title, day: task.day, done: task.done ?? false })) as unknown as AlmanacData["tasks"],
    habits: [],
    timer: { kind: "idle", taskId: null },
    sessions: [],
  };
}
