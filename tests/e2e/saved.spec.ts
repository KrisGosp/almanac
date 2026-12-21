import { chromium, expect, test, webkit } from "@playwright/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";
import { addField, days, stored, storedTasks, tasksIn } from "../support/almanac";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const titles = ["First", "Second", "Third"];
const shown = (page: Parameters<typeof tasksIn>[0]) => tasksIn(page, "Tue").getByRole("checkbox");

test("three tasks survive a reload", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  for (const title of titles) {
    await addField(page, "Tue").fill(title);
    await addField(page, "Tue").press("Enter");
    await expect(tasksIn(page, "Tue").filter({ hasText: title })).toHaveCount(1);
  }

  await page.reload();

  await expect(shown(page)).toHaveCount(3);
  for (const title of titles) await expect(tasksIn(page, "Tue").getByRole("checkbox", { name: title })).toBeVisible();
  expect(await storedTasks(page)).toEqual(titles.map((title) => ({ title, day: days.Tue.iso, done: false })));
});

test("three tasks survive closing the browser and reopening the same profile", async ({}, testInfo) => {
  const { defaultBrowserType, baseURL, ...device } = testInfo.project.use;
  const profile = mkdtempSync(join(tmpdir(), "almanac-profile-"));
  const launch = async () => {
    const context = await (defaultBrowserType === "webkit" ? webkit : chromium).launchPersistentContext(profile, { ...device, baseURL });
    const page = context.pages()[0] ?? (await context.newPage());
    const pageErrors = consoleErrors(page);
    await stubApis(page, "christmas-week");
    await page.goto("/");
    return { context, page, pageErrors };
  };
  try {
    const first = await launch();
    for (const title of titles) {
      await addField(first.page, "Tue").fill(title);
      await addField(first.page, "Tue").press("Enter");
      await expect(tasksIn(first.page, "Tue").filter({ hasText: title })).toHaveCount(1);
    }
    expect(first.pageErrors).toEqual([]);
    await first.context.close();

    const second = await launch();
    await expect(shown(second.page)).toHaveCount(3);
    for (const title of titles) await expect(tasksIn(second.page, "Tue").getByRole("checkbox", { name: title })).toBeVisible();
    expect(await storedTasks(second.page)).toHaveLength(3);
    expect(second.pageErrors).toEqual([]);
    await second.context.close();
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
});

test("saved text that is not valid is copied to a backup before the first write", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: { raw: "{not json" } });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  const before = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("almanac.backup.")));
  expect(before).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("almanac"))).toBe("{not json");

  await addField(page, "Tue").fill("After the backup");
  await addField(page, "Tue").press("Enter");
  await expect(tasksIn(page, "Tue")).toHaveCount(1);

  const backups = await page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith("almanac.backup.")));
  expect(backups).toHaveLength(1);
  expect(backups[0][0]).toMatch(/^almanac\.backup\.\d+$/);
  expect(backups[0][1]).toBe("{not json");
  expect(await storedTasks(page)).toEqual([{ title: "After the backup", day: days.Tue.iso, done: false }]);
});

test("a saved version the page does not know is backed up, not dropped", async ({ page }) => {
  const future = JSON.stringify({ version: 2, tasks: [] });
  await stubApis(page, "christmas-week", {}, { saved: { raw: future } });
  await page.goto("/");
  await addField(page, "Mon").fill("Fresh start");
  await addField(page, "Mon").press("Enter");
  await expect(tasksIn(page, "Mon")).toHaveCount(1);

  const backups = await page.evaluate(() =>
    Object.entries(localStorage)
      .filter(([key]) => key.startsWith("almanac.backup."))
      .map(([, value]) => value),
  );
  expect(backups).toEqual([future]);
  expect((await stored(page)).version).toBe(1);
});

test("two pages in one context see each other's tasks", async ({ context, page }) => {
  await stubApis(page, "christmas-week");
  const other = await context.newPage();
  const otherErrors = consoleErrors(other);
  await stubApis(other, "christmas-week");
  await page.goto("/");
  await other.goto("/");
  await expect(addField(other, "Tue")).toBeVisible();

  await addField(page, "Tue").fill("From page one");
  await addField(page, "Tue").press("Enter");
  await expect(tasksIn(other, "Tue").filter({ hasText: "From page one" })).toHaveCount(1);

  await addField(other, "Tue").fill("From page two");
  await addField(other, "Tue").press("Enter");

  for (const view of [page, other]) {
    await expect(shown(view)).toHaveCount(2);
    await expect(tasksIn(view, "Tue").getByRole("checkbox", { name: "From page one" })).toBeVisible();
    await expect(tasksIn(view, "Tue").getByRole("checkbox", { name: "From page two" })).toBeVisible();
  }
  expect((await storedTasks(page)).map((task) => task.title)).toEqual(["From page one", "From page two"]);
  expect(await storedTasks(other)).toEqual(await storedTasks(page));
  expect(otherErrors).toEqual([]);
});
