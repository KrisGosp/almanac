const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const nav = (page, view) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const hydrated = (page) => page.getByRole("heading", { level: 1, name: /^Week of / }).waitFor();
const button = (page, name) => page.getByRole("button", { name, exact: true });
const picker = (page) => page.getByRole("combobox", { name: "Task" });
const minute = 60_000;
const cards = "Send Christmas cards";
const saved = { version: 1, tasks: [{ id: "cards", title: cards, day: "2026-12-21", done: false }], habits: [], timer: { kind: "idle", taskId: null }, sessions: [] };

async function look(page) {
  return page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("almanac") ?? "null");
    return {
      timer: document.querySelector('[role="timer"]')?.textContent,
      summary: document.querySelector(".focus-summary")?.textContent,
      buttons: [...document.querySelectorAll(".focus-buttons button")].map((element) => element.textContent),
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

async function driveLocal(ctx) {
  const checks = [];
  const log = async (page, action) => {
    ctx.log(`- action: ${action}`);
    const seen = await look(page);
    ctx.log(`- observed: ${JSON.stringify(seen)}`);
    return seen;
  };
  const shows = (page, text) => page.getByText(text, { exact: true }).first().waitFor();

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
  await shows(page, "1 session today, 25 min");
  seen = await log(page, "hide the page, fast-forward 20:00, show it");
  const ended = running.startedAtMs + 25 * minute - running.bankedMs;
  checks.push(["hidden: idle at 25:00, `1 session today, 25 min`, one 25 min session at the right end time", seen.timer === "25:00" && seen.buttons.includes("Start") && same(seen.sessions, [{ taskId: "cards", endedAtMs: ended, minutes: 25 }]) && same(seen.storedTimer, { kind: "idle", taskId: "cards" })]);
  const afterCompletion = seen.sessions;
  await page.reload();
  await hydrated(page);
  await nav(page, "Focus").click();
  await shows(page, "1 session today, 25 min");
  seen = await log(page, "reload after the completion");
  checks.push(["completion reload: summary and stored sessions unchanged", seen.summary === "1 session today, 25 min" && same(seen.sessions, afterCompletion)]);

  await button(page, "Start").click();
  await page.clock.fastForward("03:00");
  await shows(page, "22:00");
  await button(page, "Reset").click();
  await shows(page, "25:00");
  seen = await log(page, "Start, fast-forward 3:00, Reset");
  checks.push(["reset: 25:00 and the summary is unchanged", seen.timer === "25:00" && seen.summary === "1 session today, 25 min" && same(seen.sessions, afterCompletion)]);

  await button(page, "Start").click();
  await page.clock.fastForward("12:40");
  await button(page, "Finish task").click();
  await shows(page, "2 sessions today, 37 min");
  const afterFinish = (await look(page)).sessions;
  await nav(page, "Plan").click();
  await hydrated(page);
  const ticked = await page.getByRole("checkbox", { name: cards }).isChecked();
  seen = await log(page, "Start, fast-forward 12:40, Finish task, open the Plan view");
  checks.push(["finish: the task is ticked in the Plan view and the summary reads `2 sessions today, 37 min`", ticked && seen.summary === "2 sessions today, 37 min" && afterFinish.length === 2 && afterFinish[1].minutes === 12]);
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
  checks.push(["plan: the panel shows the Focus view's timer and summary, and Start there starts it", inView.timer === inPanel.timer && inView.summary === inPanel.summary && seen.storedTimer.kind === "running" && seen.buttons.includes("Pause")]);

  await page.getByRole("list", { name: "Tasks, Monday 21 December" }).getByRole("listitem").filter({ hasText: "Write the letters" }).getByRole("button", { name: "Delete" }).click();
  await button(page, "Choose a task").waitFor();
  seen = await log(page, "delete `Write the letters` while the timer runs");
  checks.push(["delete: idle at 25:00 with no task, no session added", seen.timer === "25:00" && seen.summary === "2 sessions today, 37 min" && same(seen.sessions, afterFinish)]);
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
  return [["live: the Focus view shows the timer and a summary", /^\d\d:\d\d$/.test(seen.timer ?? "") && /today/.test(seen.summary ?? "")]];
}

export default function driveFocus(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
