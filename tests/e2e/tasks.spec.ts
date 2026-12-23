import { expect, test } from "@playwright/test";
import { emptyData } from "../../src/domain/data";
import { tabTo } from "../support/keyboard.mjs";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";
import { watchWrites } from "../support/writes.mjs";
import { addField, column, days, savedText, savedWith, stored, storedTasks, tasksIn } from "../support/almanac";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

test("add with the keyboard, tick, untick, move with Move to day, delete", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  const input = addField(page, "Tue");
  await expect(input).toBeVisible();

  await tabTo(page, input);
  await page.keyboard.type("Buy the tree");
  await page.keyboard.press("Enter");
  const row = tasksIn(page, "Tue").filter({ hasText: "Buy the tree" });
  await expect(row).toHaveCount(1);
  await expect(input).toHaveValue("");
  expect(await storedTasks(page)).toEqual([{ title: "Buy the tree", day: days.Tue.iso, done: false }]);

  await row.getByRole("checkbox", { name: "Buy the tree" }).check();
  await expect(row.getByRole("checkbox", { name: "Buy the tree" })).toBeChecked();
  expect(await storedTasks(page)).toEqual([{ title: "Buy the tree", day: days.Tue.iso, done: true }]);

  await row.getByRole("checkbox", { name: "Buy the tree" }).uncheck();
  await expect(row.getByRole("checkbox", { name: "Buy the tree" })).not.toBeChecked();
  expect(await storedTasks(page)).toEqual([{ title: "Buy the tree", day: days.Tue.iso, done: false }]);

  await expect(row.getByRole("combobox", { name: "Move to day" }).getByRole("option")).toHaveCount(7);
  await row.getByRole("combobox", { name: "Move to day" }).selectOption({ label: days.Thu.short });
  await expect(tasksIn(page, "Tue")).toHaveCount(0);
  await expect(tasksIn(page, "Thu").filter({ hasText: "Buy the tree" })).toHaveCount(1);
  expect(await storedTasks(page)).toEqual([{ title: "Buy the tree", day: days.Thu.iso, done: false }]);

  await tasksIn(page, "Thu").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  expect(await storedTasks(page)).toEqual([]);
});

test("an empty or blank title adds nothing", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  const input = addField(page, "Mon");
  await expect(input).toBeVisible();
  const before = await savedText(page);
  await input.press("Enter");
  await input.fill("   ");
  await input.press("Enter");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  expect(before).toBe(JSON.stringify(emptyData));
  expect(await savedText(page)).toBe(before);
});

test("dragging a task from Mon onto Sat moves it", async ({ page }, testInfo) => {
  test.skip(!["Desktop Chrome", "Desktop Safari"].includes(testInfo.project.name), "drag and drop is checked in one desktop profile per engine");
  await stubApis(page, "christmas-week", {}, { saved: savedWith([{ title: "Drag me", day: days.Mon.iso }]) });
  await page.goto("/");
  await expect(tasksIn(page, "Mon")).toHaveCount(1);

  await tasksIn(page, "Mon").first().getByText("Drag me").dragTo(column(page, "Sat"));

  await expect(tasksIn(page, "Sat").filter({ hasText: "Drag me" })).toHaveCount(1);
  await expect(tasksIn(page, "Mon")).toHaveCount(0);
  expect(await storedTasks(page)).toEqual([{ title: "Drag me", day: days.Sat.iso, done: false }]);
});

test("a task dropped on the day it shows on writes nothing, and on another day writes once", async ({ page }, testInfo) => {
  test.skip(!["Desktop Chrome", "Desktop Safari"].includes(testInfo.project.name), "drag and drop is checked in one desktop profile per engine");
  const saved = savedWith([
    { title: "Late", day: "2026-12-19" },
    { title: "Stays on Tuesday", day: days.Tue.iso },
  ]);
  await stubApis(page, "christmas-week", {}, { saved });
  await page.goto("/");
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  const seen = await watchWrites(page);
  const before = await storedTasks(page);

  await tasksIn(page, "Tue").getByText("Stays on Tuesday").dragTo(column(page, "Tue"));
  await expect.poll(async () => (await seen()).drops).toBe(1);
  expect(await seen()).toEqual({ writes: 0, drops: 1 });

  await tasksIn(page, "Mon").getByText("Late").dragTo(column(page, "Mon"));
  await expect.poll(async () => (await seen()).drops).toBe(2);
  expect(await seen()).toEqual({ writes: 0, drops: 2 });
  expect(await storedTasks(page)).toEqual(before);
  await expect(page.getByText("Carried over")).toBeVisible();

  await tasksIn(page, "Mon").getByText("Late").dragTo(column(page, "Thu"));
  await expect(tasksIn(page, "Thu").getByRole("checkbox", { name: "Late" })).toBeVisible();
  expect(await seen()).toEqual({ writes: 1, drops: 3 });
  expect(await storedTasks(page)).toEqual([{ title: "Late", day: days.Thu.iso, done: false }, before[1]]);
});

test("a carried-over task shows under Today, and ticking it moves it to today", async ({ page }) => {
  await stubApis(
    page,
    "christmas-week",
    {},
    {
      saved: savedWith([
        { title: "Late", day: "2026-12-19" },
        { title: "Old and done", day: "2026-12-19", done: true },
      ]),
    },
  );
  await page.goto("/");

  const row = tasksIn(page, "Mon");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Late");
  await expect(row.getByText("Carried over")).toBeVisible();
  await expect(page.getByText("Old and done")).toHaveCount(0);
  expect((await stored(page)).tasks[0].day).toBe("2026-12-19");

  await row.getByRole("checkbox", { name: "Late" }).check();
  await expect(row.getByRole("checkbox", { name: "Late" })).toBeChecked();
  await expect(page.getByText("Carried over")).toHaveCount(0);
  expect((await storedTasks(page))[0]).toEqual({ title: "Late", day: days.Mon.iso, done: true });
});

test("at midnight an unfinished task from today shows under the new Today as carried over", async ({ page }) => {
  await stubApis(page, "before-midnight", {}, { saved: savedWith([{ title: "Not yet done", day: days.Mon.iso }]) });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Week of 21 December");
  await expect(tasksIn(page, "Mon")).toHaveCount(1);
  await expect(page.getByText("Carried over")).toHaveCount(0);

  await page.clock.fastForward("01:00");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Week of 22 December");
  const today = page.locator('[aria-current="date"]');
  await expect(today.getByText("Today")).toBeVisible();
  await expect(today.getByRole("checkbox", { name: "Not yet done" })).toBeVisible();
  await expect(today.getByText("Carried over")).toBeVisible();
  expect((await storedTasks(page))[0].day).toBe(days.Mon.iso);
});

test("with all three APIs failing, add, tick and move still work", async ({ page }) => {
  await stubApis(page, "christmas-week", { openMeteo: "fail", nager: "fail", dummyjson: "fail" });
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Forecast unavailable");

  await addField(page, "Tue").fill("Still works");
  await addField(page, "Tue").press("Enter");
  const row = tasksIn(page, "Tue").filter({ hasText: "Still works" });
  await expect(row).toHaveCount(1);
  await row.getByRole("checkbox", { name: "Still works" }).check();
  await row.getByRole("combobox", { name: "Move to day" }).selectOption({ label: days.Thu.short });
  await expect(tasksIn(page, "Thu").getByRole("checkbox", { name: "Still works" })).toBeChecked();
  expect(await storedTasks(page)).toEqual([{ title: "Still works", day: days.Thu.iso, done: true }]);
});
