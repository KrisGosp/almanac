import { tabTo } from "../../../../../tests/support/keyboard.mjs";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const nav = (page, view) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const hydrated = (page) => page.getByRole("heading", { level: 1, name: /^Week of / }).waitFor();
const button = (page, name) => page.getByRole("button", { name, exact: true });
const picker = (page) => page.getByRole("combobox", { name: "Task" });
const minute = 60_000;
const cards = "Send Christmas cards";
const letters = "Write the letters";
const noTask = { kind: "idle", task: null };
const cardsRef = { kind: "task", id: "cards" };
const task = (id, title, done = false) => ({ id, title, day: "2026-12-21", done });
/** The MVP's format, so the drive also runs the migration. */
const savedWith = (tasks, timer = { kind: "idle", taskId: null }) => ({ version: 1, tasks, habits: [], timer, sessions: [] });
const saved = savedWith([task("cards", cards)]);

async function look(page) {
  return page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("almanac.v2") ?? "null");
    return {
      timer: document.querySelector('[role="timer"]')?.textContent,
      summary: document.querySelector(".focus-summary")?.textContent,
      totals: [...document.querySelectorAll(".focus-totals dd")].map((element) => element.textContent.replaceAll("\u00a0", " ")),
      blocks: [...document.querySelectorAll(".focus-day[aria-current] .focus-block-text")].map((element) => element.textContent.replaceAll("\u00a0", " ")),
      buttons: [...document.querySelectorAll(".focus-panel button, .focus-dock button")].map((element) => element.textContent),
      storedTimer: data?.timer,
      sessions: data?.sessions,
    };
  });
}

async function setHidden(page, hidden) {
  await page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (value ? "hidden" : "visible") });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

async function openPlan(ctx, options) {
  const page = await ctx.open(options);
  await page.goto(ctx.url + "/");
  await hydrated(page);
  return page;
}

async function observe(ctx, page, action, more = {}) {
  ctx.log(`- action: ${action}`);
  const seen = { ...(await look(page)), ...more };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  return seen;
}

async function chooseTask(page, title) {
  await nav(page, "Focus").click();
  await picker(page).selectOption({ label: title });
}

async function setTicked(page, title, ticked) {
  await nav(page, "Plan").click();
  await hydrated(page);
  await page.getByRole("checkbox", { name: title }).setChecked(ticked);
  await button(page, "Choose a task").waitFor();
  await nav(page, "Focus").click();
  return picker(page).inputValue();
}

const hasNoTask = (seen, total) => seen.picker === "" && seen.timer === "25:00" && same(seen.totals, [total, total]) && same(seen.storedTimer, noTask);

async function driveTicks(ctx) {
  const checks = [];
  const scenario = "christmas-week";
  const open = (timer, done) => openPlan(ctx, { scenario, saved: savedWith([task("cards", cards, done), task("letters", letters)], timer) });

  ctx.log("\n### tick the timer's task in the Plan view (one context per case)");
  const running = await open();
  await chooseTask(running, cards);
  await button(running, "Start").click();
  await running.clock.fastForward("10:00");
  let seen = await observe(ctx, running, "choose `Send Christmas cards`, Start, fast-forward 10:00, tick it in the Plan view, open the Focus view", { picker: await setTicked(running, cards, true) });
  await ctx.capture("ticked");
  checks.push(["tick running: both totals read `10 min`, idle at 25:00 and an empty picker", hasNoTask(seen, "10 min") && seen.sessions.length === 1 && seen.sessions[0].minutes === 10]);

  const paused = await open();
  await chooseTask(paused, cards);
  await button(paused, "Start").click();
  await paused.clock.fastForward("10:00");
  await button(paused, "Pause").click();
  await paused.clock.fastForward("05:00");
  seen = await observe(ctx, paused, "choose, Start, fast-forward 10:00, Pause, fast-forward 5:00, tick it in the Plan view, open the Focus view", { picker: await setTicked(paused, cards, true) });
  checks.push(["tick paused: both totals read `10 min`, idle at 25:00 and an empty picker", hasNoTask(seen, "10 min") && seen.sessions.length === 1 && seen.sessions[0].minutes === 10]);

  const idle = await open();
  await chooseTask(idle, cards);
  seen = await observe(ctx, idle, "choose without Start, tick it in the Plan view, open the Focus view", { picker: await setTicked(idle, cards, true) });
  checks.push(["tick idle: both totals read `0 min` and an empty picker", hasNoTask(seen, "0 min") && seen.sessions.length === 0]);
  seen = await observe(ctx, idle, "untick it in the Plan view, open the Focus view", { picker: await setTicked(idle, cards, false) });
  checks.push(["untick idle: both totals still read `0 min` and an empty picker", hasNoTask(seen, "0 min") && seen.sessions.length === 0]);

  const old = await open({ kind: "idle", taskId: "cards" }, true);
  await button(old, "Choose a task").waitFor();
  await nav(old, "Focus").click();
  seen = await observe(ctx, old, "open with an idle timer saved on a finished task, open the Focus view", { picker: await picker(old).inputValue() });
  const untickedPicker = await setTicked(old, cards, false);
  const after = await observe(ctx, old, "untick that task in the Plan view, open the Focus view", { picker: untickedPicker });
  checks.push(["saved idle timer on a finished task: an empty picker, also after an untick", seen.picker === "" && hasNoTask(after, "0 min")]);
  return checks;
}

const focused = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return element === document.body ? "body" : (element.getAttribute("aria-label") ?? element.textContent);
  });

async function driveKeyboard(ctx, page, first, second) {
  const checks = [];
  const press = async (name) => {
    await tabTo(page, button(page, name));
    await page.keyboard.press("Enter");
  };
  const expectFocus = async (action, name, more = async () => true) => {
    ctx.log(`- action: ${action}`);
    const seen = await focused(page);
    ctx.log(`- observed: ${JSON.stringify({ focused: seen })}`);
    checks.push([`keyboard: after ${action}, focus is on ${name}`, seen === name && (await more())]);
  };

  await press("Choose a task");
  await expectFocus("Choose a task", "Task");
  await picker(page).selectOption({ label: first });
  await press("Start");
  await press("Reset");
  await expectFocus("Start then Reset", "Start", () => button(page, "Start").isEnabled());
  await page.keyboard.press("Enter");
  await press("Finish task");
  await expectFocus("Finish task in the Focus view", "Task", async () => (await picker(page).inputValue()) === "");
  await picker(page).selectOption({ label: second });
  await press("Plan");
  await press("Start");
  await press("Finish task");
  await expectFocus("Finish task in the Plan panel", "Choose a task", () => page.getByRole("checkbox", { name: second }).isChecked());
  return checks;
}

async function driveLocal(ctx) {
  const checks = [];
  const log = (page, action) => observe(ctx, page, action);
  const shows = (page, text) => page.getByText(text, { exact: true }).first().waitFor();
  const totals = (page, today) => page.locator(".focus-totals dd").first().filter({ hasText: today }).waitFor();

  ctx.log("\n### choose, start, pause, reload, hidden tab, reset, finish, plan panel, delete (christmas-week, one context)");
  const page = await ctx.open({ scenario: "christmas-week", saved });
  await page.goto(ctx.url + "/");
  await hydrated(page);
  await nav(page, "Focus").click();
  await picker(page).selectOption({ label: cards });
  await button(page, "Start").click();
  await page.clock.fastForward("06:18");
  await shows(page, "18:42");
  let seen = await log(page, "Focus view, choose `Send Christmas cards`, Start, fast-forward 6:18");
  checks.push(["start: the timer reads 18:42", seen.timer === "18:42"]);
  await button(page, "Pause").click();
  await page.clock.fastForward("10:00");
  await button(page, "Start").waitFor();
  seen = await log(page, "Pause, fast-forward 10:00");
  checks.push(["pause: the timer still reads 18:42", seen.timer === "18:42" && seen.storedTimer.kind === "paused"]);

  await button(page, "Start").click();
  await page.clock.fastForward("02:00");
  await page.clock.pauseAt(await page.evaluate(() => Date.now()));
  await page.reload();
  await hydrated(page);
  await nav(page, "Focus").click();
  await shows(page, "16:42");
  const running = (await look(page)).storedTimer;
  await page.clock.resume();
  await page.clock.fastForward("00:05");
  await shows(page, "16:37");
  seen = await log(page, "Start, fast-forward 2:00, pause the mocked clock, reload, open the Focus view, resume the clock, fast-forward 5 s");
  checks.push(["reload: the timer read 16:42 and runs", seen.timer === "16:37" && running.kind === "running" && seen.buttons.includes("Pause")]);

  await setHidden(page, true);
  await page.clock.fastForward("20:00");
  await setHidden(page, false);
  await totals(page, "25 min");
  seen = await log(page, "hide the page, fast-forward 20:00, show it");
  const ended = running.startedAtMs + 25 * minute - running.bankedMs;
  checks.push(["hidden: idle at 25:00, both totals read `25 min`, one 25 min session at the right end time", seen.timer === "25:00" && same(seen.totals, ["25 min", "25 min"]) && seen.buttons.includes("Start") && same(seen.sessions, [{ task: cardsRef, endedAtMs: ended, minutes: 25 }]) && same(seen.storedTimer, { kind: "idle", task: cardsRef })]);
  const afterCompletion = seen.sessions;
  await page.reload();
  await hydrated(page);
  await nav(page, "Focus").click();
  await totals(page, "25 min");
  seen = await log(page, "reload after the completion");
  checks.push(["completion reload: totals and stored sessions unchanged", same(seen.totals, ["25 min", "25 min"]) && same(seen.sessions, afterCompletion)]);

  await button(page, "Start").click();
  await page.clock.fastForward("03:00");
  await shows(page, "22:00");
  await button(page, "Reset").click();
  await shows(page, "25:00");
  seen = await log(page, "Start, fast-forward 3:00, Reset");
  checks.push(["reset: 25:00 and the totals are unchanged", seen.timer === "25:00" && same(seen.totals, ["25 min", "25 min"]) && same(seen.sessions, afterCompletion)]);

  await button(page, "Start").click();
  await page.clock.fastForward("12:40");
  await button(page, "Finish task").click();
  await totals(page, "37 min");
  seen = await log(page, "Start, fast-forward 12:40, Finish task");
  await ctx.capture("finished");
  checks.push(["finish: both totals read `37 min` and the map shows two sessions today", same(seen.totals, ["37 min", "37 min"]) && seen.blocks.length === 2 && seen.blocks[1].endsWith("12 min")]);
  const afterFinish = seen.sessions;
  await nav(page, "Plan").click();
  await hydrated(page);
  const ticked = await page.getByRole("checkbox", { name: cards }).isChecked();
  seen = await log(page, "open the Plan view");
  checks.push(["finish in plan: the task is ticked in the Plan view and the summary reads `2 sessions today, 37 min`", ticked && seen.summary === "2 sessions today, 37 min" && afterFinish.length === 2 && afterFinish[1].minutes === 12]);
  await page.reload();
  await hydrated(page);
  await shows(page, "2 sessions today, 37 min");
  seen = await log(page, "reload after Finish task");
  checks.push(["finish reload: summary and stored sessions unchanged", seen.summary === "2 sessions today, 37 min" && same(seen.sessions, afterFinish)]);

  const field = page.getByRole("textbox", { name: "Add a task, Monday 21 December" });
  await field.fill("Write the letters");
  await field.press("Enter");
  await button(page, "Choose a task").click();
  await page.getByRole("heading", { level: 1, name: "Focus" }).waitFor();
  await picker(page).selectOption({ label: "Write the letters" });
  const inView = await look(page);
  await nav(page, "Plan").click();
  await hydrated(page);
  await button(page, "Start").waitFor();
  const inPanel = await look(page);
  await button(page, "Start").click();
  await page.clock.fastForward("01:00");
  await shows(page, "24:00");
  seen = await log(page, "add `Write the letters`, Choose a task opens the Focus view, choose it, open the Plan view, Start there, fast-forward 1:00");
  await ctx.capture();
  checks.push(["plan: the panel shows the Focus view's timer and the same time today, and Start there starts it", inView.timer === inPanel.timer && inView.totals[0] === "37 min" && inPanel.summary === "2 sessions today, 37 min" && seen.storedTimer.kind === "running" && seen.buttons.includes("Pause")]);

  await page.getByRole("list", { name: "Tasks, Monday 21 December" }).getByRole("listitem").filter({ hasText: "Write the letters" }).getByRole("button", { name: "Delete" }).click();
  await button(page, "Choose a task").waitFor();
  seen = await log(page, "delete `Write the letters` while the timer runs");
  checks.push(["delete: idle at 25:00 with no task, no session added", seen.timer === "25:00" && seen.summary === "2 sessions today, 37 min" && same(seen.sessions, afterFinish)]);

  checks.push(...(await driveTicks(ctx)));

  ctx.log("\n### keyboard only (christmas-week)");
  const keys = await openPlan(ctx, { scenario: "christmas-week", saved: savedWith([task("cards", cards), task("letters", letters)]) });
  checks.push(...(await driveKeyboard(ctx, keys, cards, letters)));
  await ctx.capture("keyboard");
  return checks;
}

async function driveLive(ctx) {
  const page = await ctx.open();
  ctx.log(`- action: open ${ctx.url}/ with the real clock, open the Focus view`);
  await page.goto(ctx.url + "/");
  await hydrated(page);
  await nav(page, "Focus").click();
  await page.getByRole("heading", { level: 1, name: "Focus" }).waitFor();
  const seen = await look(page);
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  await ctx.capture();
  const checks = [["live: the Focus view shows the timer and both totals", /^\d\d:\d\d$/.test(seen.timer ?? "") && same(seen.totals, ["0 min", "0 min"])]];

  await nav(page, "Plan").click();
  await hydrated(page);
  const [first, second, third] = ["one", "two", "three"].map((name) => `Drive check ${name} ${Date.now()}`);
  const add = async (title) => {
    const field = page.getByRole("textbox", { name: /^Add a task, / }).first();
    await field.fill(title);
    await field.press("Enter");
    await page.getByRole("checkbox", { name: title }).waitFor();
  };
  ctx.log(`- action: add \`${first}\` and \`${second}\` to the first column`);
  await add(first);
  await add(second);
  checks.push(...(await driveKeyboard(ctx, page, first, second)));

  await add(third);
  await chooseTask(page, third);
  await button(page, "Start").click();
  await button(page, "Pause").waitFor();
  const ticked = await observe(ctx, page, `add \`${third}\`, choose it, Start, tick it in the Plan view, open the Focus view`, { picker: await setTicked(page, third, true) });
  await ctx.capture("ticked");
  checks.push(["live tick: the timer is idle at 25:00, the picker is empty and no session under a minute is recorded", hasNoTask(ticked, "0 min") && ticked.sessions.length === 0]);
  return checks;
}

export default function driveFocus(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
