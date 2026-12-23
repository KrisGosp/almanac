import { chromium, expect, test, webkit, type Page } from "@playwright/test";
import type { AlmanacData } from "../../src/domain/data";
import { tabTo } from "../support/keyboard.mjs";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";
import { addField, savedWith, stored, tasksIn } from "../support/almanac";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const tab = (page: Page, view: "Plan" | "Habits" | "Focus") => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const hydrated = (page: Page) => expect(page.getByRole("heading", { level: 1, name: "Week of 21 December" })).toBeVisible();
const timer = (page: Page) => page.getByRole("timer");
const summary = (page: Page, text: string) => expect(page.getByText(text, { exact: true })).toBeVisible();
const totals = (page: Page, today: string, week: string) => expect(page.locator(".focus-totals dd")).toHaveText([today, week]);
const sessionsOn = (page: Page, day: string) => page.getByRole("list", { name: `Sessions, ${day}` }).getByRole("listitem");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const cards = { title: "Send Christmas cards", day: "2026-12-21" };
const at = (text: string) => Date.parse(text);

async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (value ? "hidden" : "visible") });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

test("choose, start, pause, resume, hidden tab, reset, finish, panel and delete, in order", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: savedWith([cards]) });
  await page.goto("/");
  await hydrated(page);
  await tab(page, "Focus").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Focus");
  await expect(timer(page)).toHaveText("25:00");
  await totals(page, "0 min", "0 min");
  await expect(page.getByText("Your finished sessions will show here by task.")).toBeVisible();
  await expect(button(page, "Start")).toBeDisabled();
  await page.getByRole("combobox", { name: "Task" }).selectOption({ label: cards.title });

  await button(page, "Start").click();
  await page.clock.fastForward("06:18");
  await expect(timer(page)).toHaveText("18:42");
  await expect(page.getByRole("combobox", { name: "Task" })).toHaveCount(0);
  await expect(page.locator(".focus-dock .focus-task")).toHaveText(cards.title);
  await expect(sessionsOn(page, "Monday 21 December")).toHaveText([`${cards.title}, not finished yet`]);
  await button(page, "Pause").click();
  await page.clock.fastForward("10:00");
  await expect(timer(page)).toHaveText("18:42");
  await expect(button(page, "Start")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Task" })).toHaveCount(0);

  await button(page, "Start").click();
  await page.clock.fastForward("02:00");
  await page.clock.pauseAt(await page.evaluate(() => Date.now()));
  await page.reload();
  await hydrated(page);
  await tab(page, "Focus").click();
  await expect(timer(page)).toHaveText("16:42");
  await expect(button(page, "Pause")).toBeVisible();
  await page.clock.resume();
  await page.clock.fastForward("00:05");
  await expect(timer(page)).toHaveText("16:37");
  const running = (await stored(page)).timer;
  expect(running.kind).toBe("running");
  if (running.kind !== "running") return;

  await setHidden(page, true);
  await page.clock.fastForward("20:00");
  await setHidden(page, false);
  await expect(button(page, "Start")).toBeVisible();
  await expect(timer(page)).toHaveText("25:00");
  await totals(page, "25 min", "25 min");
  const afterCompletion = (await stored(page)).sessions;
  expect(afterCompletion).toEqual([{ taskId: running.taskId, endedAtMs: running.startedAtMs + 25 * 60_000 - running.bankedMs, minutes: 25 }]);
  expect((await stored(page)).timer).toEqual({ kind: "idle", taskId: running.taskId });

  await page.reload();
  await hydrated(page);
  await tab(page, "Focus").click();
  await expect(timer(page)).toHaveText("25:00");
  await totals(page, "25 min", "25 min");
  expect((await stored(page)).sessions).toEqual(afterCompletion);

  await button(page, "Start").click();
  await page.clock.fastForward("03:00");
  await button(page, "Reset").click();
  await expect(timer(page)).toHaveText("25:00");
  await totals(page, "25 min", "25 min");
  expect((await stored(page)).sessions).toEqual(afterCompletion);

  await button(page, "Start").click();
  await page.clock.fastForward("12:40");
  await button(page, "Finish task").click();
  await totals(page, "37 min", "37 min");
  await expect(sessionsOn(page, "Monday 21 December")).toHaveCount(2);
  await expect(sessionsOn(page, "Monday 21 December").last()).toHaveAttribute("data-fresh", "true");
  await expect(sessionsOn(page, "Monday 21 December").last()).toContainText(/Send Christmas cards, \d\d:\d\d, 12\smin/);
  await expect(page.locator(".focus-tasks li")).toHaveText([/Send Christmas cards\s*37\smin/]);
  await expect(timer(page)).toHaveText("25:00");
  const afterFinish = (await stored(page)).sessions;
  expect(afterFinish).toHaveLength(2);
  expect(afterFinish[1].minutes).toBe(12);
  expect((await stored(page)).timer).toEqual({ kind: "idle", taskId: null });
  await tab(page, "Plan").click();
  await expect(page.getByRole("checkbox", { name: cards.title })).toBeChecked();

  await page.reload();
  await hydrated(page);
  await summary(page, "2 sessions today, 37 min");
  expect((await stored(page)).sessions).toEqual(afterFinish);

  await addField(page, "Mon").fill("Write the letters");
  await addField(page, "Mon").press("Enter");
  await expect(button(page, "Choose a task")).toBeVisible();
  await button(page, "Choose a task").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Focus");
  const choices = await page.getByRole("combobox", { name: "Task" }).locator("option").allInnerTexts();
  expect(choices).toEqual(["Choose a task", "Write the letters"]);
  await page.getByRole("combobox", { name: "Task" }).selectOption({ label: "Write the letters" });
  const shown = await timer(page).innerText();
  await tab(page, "Plan").click();
  await expect(page.getByRole("heading", { level: 2, name: "Focus" })).toBeVisible();
  await expect(timer(page)).toHaveText(shown);
  await expect(page.locator(".focus-summary")).toHaveText("2 sessions today, 37 min");
  await expect(page.locator(".focus-task")).toHaveText("Write the letters");
  await button(page, "Start").click();
  await expect(button(page, "Pause")).toBeVisible();
  expect((await stored(page)).timer.kind).toBe("running");
  await page.clock.fastForward("01:00");
  await expect(timer(page)).toHaveText("24:00");

  await tasksIn(page, "Mon").filter({ hasText: "Write the letters" }).getByRole("button", { name: "Delete" }).click();
  await expect(button(page, "Choose a task")).toBeVisible();
  await expect(timer(page)).toHaveText("25:00");
  await summary(page, "2 sessions today, 37 min");
  expect((await stored(page)).sessions).toEqual(afterFinish);
  await tab(page, "Focus").click();
  await expect(page.getByRole("combobox", { name: "Task" })).toHaveValue("");
  await expect(button(page, "Start")).toBeDisabled();
});

const letters = { title: "Write the letters", day: "2026-12-21" };
const picker = (page: Page) => page.getByRole("combobox", { name: "Task" });
const noTask = { kind: "idle", taskId: null };

async function openFocus(page: Page, saved: AlmanacData) {
  await stubApis(page, "christmas-week", {}, { saved });
  await page.goto("/");
  await hydrated(page);
  await tab(page, "Focus").click();
}

async function expectNoTask(page: Page, text: string, total: string) {
  await tab(page, "Plan").click();
  await summary(page, text);
  await expect(button(page, "Choose a task")).toBeVisible();
  await tab(page, "Focus").click();
  await totals(page, total, total);
  await expect(picker(page)).toBeEnabled();
  await expect(picker(page)).toHaveValue("");
  await expect(timer(page)).toHaveText("25:00");
  await expect(button(page, "Start")).toBeDisabled();
}

for (const paused of [false, true]) {
  test(`ticking the task of a ${paused ? "paused" : "running"} timer in the Plan view records the session and leaves no task`, async ({ page }) => {
    await openFocus(page, savedWith([cards, letters]));
    await picker(page).selectOption({ label: cards.title });
    await button(page, "Start").click();
    await page.clock.fastForward("10:00");
    if (paused) {
      await button(page, "Pause").click();
      await page.clock.fastForward("05:00");
    }
    await tab(page, "Plan").click();
    await page.getByRole("checkbox", { name: cards.title }).check();

    await expect(page.getByRole("checkbox", { name: cards.title })).toBeChecked();
    await expectNoTask(page, "1 session today, 10 min", "10 min");
    const data = await stored(page);
    expect(data.timer).toEqual(noTask);
    expect(data.sessions).toEqual([{ taskId: "seed-0", endedAtMs: expect.any(Number), minutes: 10 }]);
    await expect(picker(page).locator("option")).toHaveText(["Choose a task", letters.title]);
  });
}

test("ticking a chosen task that was never started records nothing and leaves no task, also after an untick", async ({ page }) => {
  await openFocus(page, savedWith([cards]));
  await picker(page).selectOption({ label: cards.title });
  await expect(button(page, "Start")).toBeEnabled();

  await tab(page, "Plan").click();
  await page.getByRole("checkbox", { name: cards.title }).check();
  await expectNoTask(page, "No sessions today", "0 min");

  await tab(page, "Plan").click();
  await page.getByRole("checkbox", { name: cards.title }).uncheck();
  await expect(page.getByRole("checkbox", { name: cards.title })).not.toBeChecked();
  await expectNoTask(page, "No sessions today", "0 min");
  expect((await stored(page)).sessions).toEqual([]);
});

test("an idle timer saved on a finished task shows no task, also after an untick", async ({ page }) => {
  await openFocus(page, { ...savedWith([{ ...cards, done: true }]), timer: { kind: "idle", taskId: "seed-0" as never } });
  await expectNoTask(page, "No sessions today", "0 min");

  await tab(page, "Plan").click();
  await page.getByRole("checkbox", { name: cards.title }).uncheck();
  await expect(page.getByRole("checkbox", { name: cards.title })).not.toBeChecked();
  await expectNoTask(page, "No sessions today", "0 min");
});

test("with the keyboard only, focus moves on after Choose a task, Reset and Finish task", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: savedWith([cards, letters]) });
  await page.goto("/");
  await hydrated(page);
  const press = async (name: string) => {
    await tabTo(page, button(page, name));
    await page.keyboard.press("Enter");
  };

  await press("Choose a task");
  await expect(picker(page)).toBeFocused();

  await picker(page).selectOption({ label: cards.title });
  await press("Start");
  await expect(button(page, "Pause")).toBeFocused();
  await press("Reset");
  await expect(button(page, "Start")).toBeFocused();
  await expect(timer(page)).toHaveText("25:00");

  await page.keyboard.press("Enter");
  await expect(button(page, "Pause")).toBeFocused();
  await press("Finish task");
  await expect(picker(page)).toBeFocused();
  await expect(picker(page)).toHaveValue("");

  await picker(page).selectOption({ label: letters.title });
  await press("Plan");
  await press("Start");
  await press("Finish task");
  await expect(button(page, "Choose a task")).toBeFocused();
  await expect(page.getByRole("checkbox", { name: letters.title })).toBeChecked();

  await press("Focus");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Focus");
  await expect(tab(page, "Focus")).toBeFocused();
});

test("Reset of a running timer saved on a finished task moves focus to the picker, because Start is disabled", async ({ page }) => {
  const startedAtMs = at("2026-12-21T08:55:00+02:00");
  await stubApis(page, "christmas-week", {}, { saved: { ...savedWith([{ ...cards, done: true }]), timer: { kind: "running", taskId: "seed-0", startedAtMs, bankedMs: 0 } } });
  await page.goto("/");
  await hydrated(page);
  await tabTo(page, tab(page, "Focus"));
  await page.keyboard.press("Enter");
  await expect(picker(page)).toHaveCount(0);
  await expect(page.locator(".focus-dock .focus-task")).toHaveText(cards.title);

  await tabTo(page, button(page, "Reset"));
  await page.keyboard.press("Enter");
  await expect(picker(page)).toBeFocused();
  await expect(picker(page)).toHaveValue("");
  await expect(button(page, "Start")).toBeDisabled();
  expect((await stored(page)).sessions).toEqual([]);
});

test("a session that ended while the page was closed is recorded once, even with two pages open", async ({ context, page }) => {
  const startedAtMs = at("2026-12-21T08:20:00+02:00");
  const saved: AlmanacData = { ...savedWith([cards]), timer: { kind: "running", taskId: "seed-0" as never, startedAtMs, bankedMs: 0 } };
  const other = await context.newPage();
  const otherErrors = consoleErrors(other);
  await stubApis(page, "christmas-week", {}, { saved });
  await stubApis(other, "christmas-week", {}, { saved });
  await Promise.all([page.goto("/"), other.goto("/")]);
  for (const view of [page, other]) {
    await hydrated(view);
    await expect(button(view, "Start")).toBeVisible();
    await summary(view, "1 session today, 25 min");
  }
  expect((await stored(page)).sessions).toEqual([{ taskId: "seed-0", endedAtMs: startedAtMs + 25 * 60_000, minutes: 25 }]);
  expect(otherErrors).toEqual([]);
});

test("a recorded session survives closing the browser and reopening the same profile", async ({}, testInfo) => {
  const { defaultBrowserType, baseURL, ...device } = testInfo.project.use;
  const profile = testInfo.outputPath("profile");
  const session = { taskId: "seed-0", endedAtMs: at("2026-12-21T08:00:00+02:00"), minutes: 25 };
  const saved = { ...savedWith([cards]), sessions: [session] } as unknown as AlmanacData;
  const launch = async () => {
    const context = await (defaultBrowserType === "webkit" ? webkit : chromium).launchPersistentContext(profile, { ...device, baseURL });
    const page = context.pages()[0] ?? (await context.newPage());
    const pageErrors = consoleErrors(page);
    await stubApis(page, "christmas-week", {}, { saved });
    await page.goto("/");
    await hydrated(page);
    await tab(page, "Focus").click();
    return { context, page, pageErrors };
  };
  const first = await launch();
  await totals(first.page, "25 min", "25 min");
  await first.page.getByRole("combobox", { name: "Task" }).selectOption({ label: cards.title });
  await button(first.page, "Start").click();
  await first.page.clock.fastForward("30:00");
  await expect(button(first.page, "Start")).toBeVisible();
  await totals(first.page, "50 min", "50 min");
  const before = (await stored(first.page)).sessions;
  expect(before).toHaveLength(2);
  expect(first.pageErrors).toEqual([]);
  await first.context.close();

  const second = await launch();
  await totals(second.page, "50 min", "50 min");
  expect((await stored(second.page)).sessions).toEqual(before);
  expect(second.pageErrors).toEqual([]);
  await second.context.close();
});

test("the timer, the totals and the running session use design A's font and colours in the Focus view, and so does the Plan panel", async ({ page }) => {
  await stubApis(page, "christmas-week", {}, { saved: "focus-running" });
  await page.goto("/");
  await hydrated(page);
  const heading = expect.stringMatching(/^[\W_]*Bricolage[\W_]+Grotesque(?![\W_]*Fallback)/);
  const fontOf = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).fontFamily.split(",")[0]);
  const fillOf = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).backgroundColor);

  await expect(page.locator(".focus-panel").getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  expect.soft(await fontOf('.focus-panel [role="timer"]')).toEqual(heading);
  expect.soft(await fillOf(".focus-bar-fill")).toBe("rgb(244, 185, 66)");
  expect.soft(await fillOf(".focus-panel")).toBe("rgb(255, 255, 255)");

  await tab(page, "Focus").click();
  await expect(page.locator(".focus-dock").getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  expect.soft(await fontOf('.focus-dock [role="timer"]')).toEqual(heading);
  expect.soft(await fontOf(".focus-totals dd")).toEqual(heading);
  expect.soft(await fillOf(".focus-totals div")).toBe("rgb(249, 222, 155)");
  expect.soft(await fillOf(".focus-live")).toBe("rgb(244, 185, 66)");
});
