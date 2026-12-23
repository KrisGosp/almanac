import { chromium, expect, test, webkit, type Page } from "@playwright/test";
import { emptyData, type AlmanacData } from "../../src/domain/data";
import { migrateText } from "../../src/domain/dataV1";
import { consoleErrors, savedPreset, stubApis } from "../support/stub-apis.mjs";
import { addField, days, mvpText, savedText, savedWith, stored, storedTasks, tasksIn, type Weekday } from "../support/almanac";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const titles = ["First", "Second", "Third"];
const shown = (page: Page) => tasksIn(page, "Tue").getByRole("checkbox");

async function add(page: Page, weekday: Weekday, title: string) {
  await addField(page, weekday).fill(title);
  await addField(page, weekday).press("Enter");
  await expect(tasksIn(page, weekday).filter({ hasText: title })).toHaveCount(1);
}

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
  const profile = testInfo.outputPath("profile");
  const launch = async () => {
    const context = await (defaultBrowserType === "webkit" ? webkit : chromium).launchPersistentContext(profile, { ...device, baseURL });
    const page = context.pages()[0] ?? (await context.newPage());
    const pageErrors = consoleErrors(page);
    await stubApis(page, "christmas-week");
    await page.goto("/");
    return { context, page, pageErrors };
  };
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
});

const backups = (page: Page) => page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.includes(".backup.")));

test("unreadable text under almanac.v2 is copied to a backup before the first write", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: { raw: "{not json", key: "almanac.v2" } });
  await page.goto("/");
  await expect(addField(page, "Tue")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  expect(await backups(page)).toEqual([]);
  expect(await savedText(page)).toBe("{not json");

  await add(page, "Tue", "After the backup");

  expect(await backups(page)).toEqual([[expect.stringMatching(/^almanac\.v2\.backup\.\d+$/), "{not json"]]);
  expect(await storedTasks(page)).toEqual([{ title: "After the backup", day: days.Tue.iso, done: false }]);
  expect(await mvpText(page)).toBeNull();
});

test("a later version under almanac.v2 is backed up, not dropped", async ({ page }) => {
  const future = JSON.stringify({ version: 3, tasks: [] });
  await stubApis(page, "christmas-week", {}, { saved: { raw: future, key: "almanac.v2" } });
  await page.goto("/");
  await add(page, "Mon", "Fresh start");

  expect((await backups(page)).map(([, text]) => text)).toEqual([future]);
  expect((await stored(page)).version).toBe(2);
});

test("with unreadable text under almanac the page starts empty, and the old text stays", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: { raw: "{not json" } });
  await page.goto("/");
  await expect(addField(page, "Tue")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  expect(await stored(page)).toEqual(emptyData);

  await add(page, "Tue", "After the old text");
  await page.reload();

  await expect(shown(page)).toHaveCount(1);
  expect(await mvpText(page)).toBe("{not json");
  expect(await backups(page)).toEqual([]);
});

const mvpFull = JSON.stringify(savedPreset("mvp-full"));
const migrated = migrateText(mvpFull)!;
const view = (page: Page, name: "Plan" | "Habits" | "Focus") => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name, exact: true }).click();
const row = (page: Page, weekday: Weekday, title: string) => tasksIn(page, weekday).filter({ hasText: title });

async function expectTasksOfMvpFull(page: Page) {
  await expect(page.getByRole("checkbox")).toHaveCount(5);
  await expect(row(page, "Mon", "Reply to Aunt Maria").getByText("Carried over")).toBeVisible();
  await expect(page.getByText("Carried over")).toHaveCount(1);
  await expect(row(page, "Mon", "Send Christmas cards").getByRole("checkbox")).not.toBeChecked();
  await expect(row(page, "Mon", "Pay the electricity bill").getByRole("checkbox")).toBeChecked();
  await expect(row(page, "Tue", "Buy the tree")).toHaveCount(1);
  await expect(row(page, "Sat", "Bring the cake to grandmother")).toHaveCount(1);
}

/** Everything of the `mvp-full` preset, in all three views. */
async function expectMvpFull(page: Page) {
  await expectTasksOfMvpFull(page);
  const panel = page.locator(".focus-panel");
  await expect(panel.locator(".focus-task")).toHaveText("Send Christmas cards");
  await expect(panel.getByRole("timer")).toHaveText(/^1[78]:\d\d$/);
  await expect(panel.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await expect(panel.getByText("2 sessions today, 32 min", { exact: true })).toBeVisible();
  await expect(page.locator(".habit-streak")).toHaveText(["3 day streak", "0 day streak", "0 day streak"]);

  await view(page, "Habits");
  await expect(page.locator(".habit-row h2")).toHaveText(["Run", "Read", "Stretch"]);
  await expect(page.locator(".habit-row p")).toHaveText(["3 days in a row", "Last done 3 days ago", "Not started yet"]);
  const ticked = await page.locator('.habit-row [aria-pressed="true"]').evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")));
  expect(ticked).toEqual(["Run, today", "Run, Sat 19 December", "Run, Sun 20 December", "Read, Fri 18 December"]);

  await view(page, "Focus");
  await expect(page.locator(".focus-totals dd")).toHaveText([/^32\smin$/, /^1\sh\s9\smin$/]);
  await expect(page.locator(".focus-block:not(.focus-live)")).toHaveText([/Return the library books, 17:35, 25\smin/, /Deleted task, 11:18, 12\smin/, /Send Christmas cards, 08:00, 25\smin/, /Pay the electricity bill, 08:38, 7\smin/]);
  await expect(page.locator(".focus-live")).toHaveText("Send Christmas cards, not finished yet");
  await view(page, "Plan");
}

test("all of mvp-full shows in the new format, and the text under almanac never changes", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: "mvp-full" });
  await page.goto("/");
  await expectMvpFull(page);
  expect(await savedText(page)).toBe(JSON.stringify(migrated));
  expect(await mvpText(page), "after the load").toBe(mvpFull);

  await add(page, "Thu", "Wrap the presents");
  expect(await mvpText(page), "after an add").toBe(mvpFull);
  await row(page, "Tue", "Buy the tree").getByRole("checkbox").check();
  expect(await mvpText(page), "after a tick").toBe(mvpFull);
  const panel = page.locator(".focus-panel");
  await panel.getByRole("button", { name: "Pause", exact: true }).click();
  await panel.getByRole("button", { name: "Start", exact: true }).click();
  await expect(panel.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  expect(await mvpText(page), "after a start").toBe(mvpFull);

  const before = await savedText(page);
  await page.reload();
  await expect(row(page, "Thu", "Wrap the presents")).toHaveCount(1);
  await expect(row(page, "Tue", "Buy the tree").getByRole("checkbox")).toBeChecked();
  await expect(page.getByRole("checkbox")).toHaveCount(6);
  expect(await savedText(page)).toBe(before);
  expect(await mvpText(page), "after a reload").toBe(mvpFull);

  const now = await stored(page);
  expect(now.tasks.slice(0, 6)).toEqual(migrated.tasks.map((task) => ({ ...task, done: task.done || task.title === "Buy the tree" })));
  expect({ habits: now.habits, sessions: now.sessions }).toEqual({ habits: migrated.habits, sessions: migrated.sessions });
});

for (const saved of ["mvp-full", undefined] as const) {
  test(`what an old tab saves after the update does not appear, when the first load found ${saved ?? "no saved data"}`, async ({ context, page }) => {
    await stubApis(page, "christmas-week", {}, { saved });
    await page.goto("/");
    await expect(addField(page, "Tue")).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(saved ? 5 : 0);
    const before = await savedText(page);
    expect(before).toBe(JSON.stringify(saved ? migrated : emptyData));

    const old = await context.newPage();
    await old.goto("/icon.svg");
    const text = JSON.stringify(savedWith([{ title: "From the old tab", day: days.Mon.iso }]));
    await old.evaluate((value) => localStorage.setItem("almanac", value), text);

    await add(page, "Thu", "From the new tab");
    await expect(page.getByText("From the old tab")).toHaveCount(0);
    await page.reload();
    await expect(row(page, "Thu", "From the new tab")).toHaveCount(1);
    await expect(page.getByRole("checkbox")).toHaveCount(saved ? 6 : 1);
    await expect(page.getByText("From the old tab")).toHaveCount(0);
    expect(await mvpText(page)).toBe(text);
  });
}

test("two pages that open at the same time over mvp-full end with the migrated data once", async ({ context, page }) => {
  const other = await context.newPage();
  const otherErrors = consoleErrors(other);
  for (const each of [page, other]) await stubApis(each, "christmas-week", {}, { saved: "mvp-full" });
  await Promise.all([page.goto("/"), other.goto("/")]);
  for (const each of [page, other]) {
    await expectTasksOfMvpFull(each);
    expect(await savedText(each)).toBe(JSON.stringify(migrated));
    expect(await mvpText(each)).toBe(mvpFull);
    expect(await backups(each)).toEqual([]);
  }
  expect(otherErrors).toEqual([]);
});

/** Makes every write to `almanac.v2` throw, until the returned function is called. */
async function failWrites(page: Page) {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    const state = { failing: true, failed: 0 };
    Object.assign(window, { writeState: state });
    Storage.prototype.setItem = function (key, value) {
      if (state.failing && key.startsWith("almanac.v2")) {
        state.failed++;
        throw new DOMException("full", "QuotaExceededError");
      }
      setItem.call(this, key, value);
    };
  });
  type Failing = { writeState: { failing: boolean; failed: number } };
  return {
    failed: () => page.evaluate(() => (window as unknown as Failing).writeState.failed),
    letWritesWork: () => page.evaluate(() => void ((window as unknown as Failing).writeState.failing = false)),
  };
}

test("when the first write fails all of mvp-full shows, and the next write saves all of it", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: "mvp-full" });
  const { failed, letWritesWork } = await failWrites(page);
  await page.goto("/");
  await expectMvpFull(page);
  expect(await failed()).toBe(1);
  expect(await savedText(page)).toBeNull();

  await letWritesWork();
  await add(page, "Thu", "Wrap the presents");

  const now = await stored(page);
  expect(now).toEqual({ ...migrated, tasks: [...migrated.tasks, { id: expect.any(String), title: "Wrap the presents", day: days.Thu.iso, time: null, done: false }] });
  expect(await mvpText(page)).toBe(mvpFull);
  await page.reload();
  await expect(page.getByRole("checkbox")).toHaveCount(6);
});

test("when no write works, a session that ended while the page was closed does not blank the page", async ({ page }) => {
  const mvp = JSON.parse(mvpFull);
  await stubApis(page, "christmas-week", {}, { saved: { ...mvp, timer: { ...mvp.timer, startedAtMs: mvp.timer.startedAtMs - 60 * 60_000 } } });
  const { failed, letWritesWork } = await failWrites(page);
  await page.goto("/");
  await expectTasksOfMvpFull(page);
  expect(await failed()).toBeGreaterThanOrEqual(2);

  await letWritesWork();
  await page.locator(".focus-panel").getByRole("button", { name: "Finish task", exact: true }).click();
  expect((await stored(page)).sessions).toHaveLength(migrated.sessions.length + 1);
  expect((await stored(page)).habits).toEqual(migrated.habits);
});

test("an add and a tick keep every field of v2-full that the page does not show yet", async ({ page }) => {
  const full = savedPreset("v2-full") as AlmanacData;
  await stubApis(page, "christmas-week", {}, { saved: "v2-full" });
  await page.goto("/");
  await expect(page.locator(".focus-panel").getByText("No task chosen")).toBeVisible();
  expect(await savedText(page)).toBe(JSON.stringify(full));

  await add(page, "Thu", "Wrap the presents");
  await row(page, "Tue", "Buy the tree").getByRole("checkbox").check();
  await expect(row(page, "Tue", "Buy the tree").getByRole("checkbox")).toBeChecked();

  const { tasks, ...others } = await stored(page);
  const { tasks: before, ...othersBefore } = full;
  expect(others).toEqual(othersBefore);
  expect(tasks).toEqual([...before.map((task) => (task.title === "Buy the tree" ? { ...task, done: true } : task)), { id: expect.any(String), title: "Wrap the presents", day: days.Thu.iso, time: null, done: false }]);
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
