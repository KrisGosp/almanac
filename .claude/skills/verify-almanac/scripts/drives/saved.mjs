import { savedPreset } from "../../../../../tests/support/stub-apis.mjs";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const nav = (page, view) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const hydrated = (page) => page.getByRole("heading", { level: 1, name: /^Week of / }).waitFor();
const button = (page, name) => page.getByRole("button", { name, exact: true });
const added = "Wrap the presents";
const dayMs = 86_400_000;

const sofiaFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" });
const sofiaDay = (ms) => sofiaFormat.format(ms);
const addDays = (day, n) => new Date(Date.parse(day) + n * dayMs).toISOString().slice(0, 10);
const presetNow = Date.parse("2026-12-21T09:00:00+02:00");

/** The `mvp-full` preset, moved so that its first moment is `now`. */
function mvpAt(now) {
  const data = savedPreset("mvp-full");
  const days = Math.round((Date.parse(sofiaDay(now)) - Date.parse(sofiaDay(presetNow))) / dayMs);
  const move = (ms) => ms + now - presetNow;
  return {
    ...data,
    tasks: data.tasks.map((task) => ({ ...task, day: addDays(task.day, days) })),
    habits: data.habits.map((habit) => ({ ...habit, doneDays: habit.doneDays.map((day) => addDays(day, days)) })),
    timer: { ...data.timer, startedAtMs: move(data.timer.startedAtMs) },
    sessions: data.sessions.map((session) => ({ ...session, endedAtMs: move(session.endedAtMs) })),
  };
}

const refTo = (id) => ({ kind: "task", id });

/** What the page must hold after it moved `mvp`, written out by hand so it does not repeat the page's own code. */
const movedFrom = (mvp) => ({
  version: 2,
  tasks: mvp.tasks.map(({ id, title, day, done }) => ({ id, title, day, time: null, done })),
  repeats: [],
  habits: mvp.habits,
  timer: { kind: "running", task: refTo(mvp.timer.taskId), startedAtMs: mvp.timer.startedAtMs, bankedMs: mvp.timer.bankedMs },
  sessions: mvp.sessions.map(({ taskId, endedAtMs, minutes }) => ({ task: refTo(taskId), endedAtMs, minutes })),
  city: { name: "Sofia", region: null, country: "Bulgaria", countryCode: "BG", latitude: 42.6977, longitude: 23.3219, timeZone: "Europe/Sofia" },
  settings: { sessionSignal: true },
});

const texts = (page) => page.evaluate(() => ({ old: localStorage.getItem("almanac"), v2: localStorage.getItem("almanac.v2") }));

/** Reads all three views and ends in the Plan view. */
async function look(ctx, page, suffix) {
  const read = (selector, attribute) =>
    page.locator(selector).evaluateAll((elements, name) => elements.map((element) => (name ? element.getAttribute(name) : element.textContent).replaceAll("\u00a0", " ")), attribute);
  const tasks = await page.locator("li.task").evaluateAll((rows) =>
    rows.map((row) => ({ title: row.querySelector("label").textContent, done: row.querySelector("input").checked, day: row.querySelector("select").value, carried: row.querySelector(".carried") !== null })),
  );
  const plan = { tasks, focusTask: await read(".focus-panel .focus-task"), timer: await read('.focus-panel [role="timer"]'), buttons: await read(".focus-panel button"), summary: await read(".focus-summary") };
  await ctx.capture(suffix);
  await nav(page, "Habits").click();
  await page.getByRole("heading", { level: 1, name: "Habits" }).waitFor();
  const habits = { names: await read(".habit-row h2"), standing: await read(".habit-row p"), ticked: await read('.habit-row [aria-pressed="true"]', "aria-label") };
  await ctx.capture(`${suffix}-habits`);
  await nav(page, "Focus").click();
  await page.getByRole("heading", { level: 1, name: "Focus" }).waitFor();
  const focus = { totals: await read(".focus-totals dd"), sessions: await read(".focus-block:not(.focus-live) .focus-block-text"), live: await read(".focus-live") };
  await ctx.capture(`${suffix}-focus`);
  await nav(page, "Plan").click();
  await hydrated(page);
  const seen = { plan, habits, focus };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  return seen;
}

const minutesText = (minutes) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);

function showsAll(seen, mvp, now) {
  const today = sofiaDay(now);
  const shownOn = (task) => (task.day < today ? today : task.day);
  const carried = (task) => task.day < today;
  const expectedTasks = mvp.tasks
    .filter((task) => !task.done || task.day >= today)
    .map((task) => ({ title: task.title, done: task.done, day: shownOn(task), carried: carried(task) }))
    .sort((a, b) => a.day.localeCompare(b.day));
  const sum = (sessions) => sessions.reduce((total, { minutes }) => total + minutes, 0);
  const todays = mvp.sessions.filter(({ endedAtMs }) => sofiaDay(endedAtMs) === today);
  const label = (day) => {
    const part = (options) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(Date.parse(day));
    return day === today ? "today" : `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "long" })}`;
  };
  const first = addDays(today, -28);
  const ticked = mvp.habits.flatMap(({ name, doneDays }) => doneDays.filter((day) => day >= first).map((day) => `${name}, ${label(day)}`));
  return [
    ["every task shows on its day, ticked or not, and the late one is carried over", same(seen.plan.tasks, expectedTasks)],
    ["the timer runs on its task, with 7 minutes or a little more gone", same(seen.plan.focusTask, ["Send Christmas cards"]) && /^1[78]:\d\d$/.test(seen.plan.timer[0]) && seen.plan.buttons.includes("Pause") && same(seen.focus.live, ["Send Christmas cards, not finished yet"])],
    ["every habit and every tick shows", same(seen.habits.names, ["Run", "Read", "Stretch"]) && same(seen.habits.standing, ["3 days in a row", "Last done 3 days ago", "Not started yet"]) && same([...seen.habits.ticked].sort(), ticked.sort())],
    [
      "every session shows, with the totals of today and of the last seven days",
      same(seen.focus.totals, [minutesText(sum(todays)), minutesText(sum(mvp.sessions))]) && seen.focus.sessions.length === mvp.sessions.length && seen.focus.sessions.some((text) => text.startsWith("Deleted task, ")),
    ],
  ];
}

async function driveMove(ctx, page, mvp, now) {
  const text = JSON.stringify(mvp);
  const checks = [];
  await page.goto(ctx.url + "/");
  await hydrated(page);
  await button(page, "Pause").waitFor();
  checks.push(...showsAll(await look(ctx, page, "moved"), mvp, now));
  let kept = await texts(page);
  ctx.log(`- observed: ${JSON.stringify({ oldTextUnchanged: kept.old === text, v2: JSON.parse(kept.v2) })}`);
  checks.push(["after the load `almanac.v2` holds exactly the moved data", kept.v2 === JSON.stringify(movedFrom(mvp))]);
  checks.push(["after the load the text under `almanac` is unchanged", kept.old === text]);

  ctx.log(`- action: add \`${added}\` to the last column, tick \`Buy the tree\`, Pause, Start, reload`);
  const field = page.getByRole("textbox", { name: /^Add a task, / }).last();
  await field.fill(added);
  await field.press("Enter");
  await page.getByRole("checkbox", { name: added }).waitFor();
  await page.getByRole("checkbox", { name: "Buy the tree" }).check();
  await button(page, "Pause").click();
  await button(page, "Start").click();
  await button(page, "Pause").waitFor();
  await page.reload();
  await hydrated(page);
  await page.getByRole("checkbox", { name: added }).waitFor();
  kept = await texts(page);
  const now2 = JSON.parse(kept.v2);
  const moved = movedFrom(mvp);
  const tasks = moved.tasks.map((task) => (task.title === "Buy the tree" ? { ...task, done: true } : task));
  ctx.log(`- observed: ${JSON.stringify({ oldTextUnchanged: kept.old === text, tasks: now2.tasks, timer: now2.timer })}`);
  checks.push([
    "after the add, tick, start and reload `almanac.v2` holds all of it plus the new task",
    same(now2.tasks.slice(0, -1), tasks) && now2.tasks.at(-1).title === added && same(now2.habits, moved.habits) && same(now2.sessions, moved.sessions) && now2.timer.kind === "running",
  ]);
  checks.push(["after the add, tick, start and reload the text under `almanac` is unchanged", kept.old === text]);
  return checks;
}

async function driveLocal(ctx) {
  const mvp = savedPreset("mvp-full");
  ctx.log("\n### MVP data moves to almanac.v2 (christmas-week, mvp-full)");
  const page = await ctx.open({ scenario: "christmas-week", saved: "mvp-full" });
  ctx.log("- action: open the page with `mvp-full` under `almanac`, look at all three views");
  const checks = await driveMove(ctx, page, mvp, presetNow);

  ctx.log("\n### a tab still open on the MVP");
  ctx.log("- action: a second page of the same context writes a task under `almanac`, then reload the first page");
  const old = await ctx.open({ sameContextAs: page });
  await old.goto(ctx.url + "/icon.svg");
  await old.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("almanac"));
    data.tasks.push({ id: "old-tab", title: "From the old tab", day: "2026-12-21", done: false });
    localStorage.setItem("almanac", JSON.stringify(data));
  });
  await page.reload();
  await page.getByRole("checkbox", { name: added }).waitFor();
  const seen = { fromTheOldTab: await page.getByText("From the old tab").count(), checkboxes: await page.getByRole("checkbox").count(), inOldKey: (await texts(page)).old.includes("From the old tab") };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["old tab: its task stays under `almanac` and does not show", seen.fromTheOldTab === 0 && seen.checkboxes === 6 && seen.inOldKey]);
  return checks;
}

async function driveLive(ctx) {
  const now = Date.now();
  const mvp = mvpAt(now);
  const page = await ctx.open({ saved: mvp });
  ctx.log(`- action: open ${ctx.url}/ in a fresh context with the real clock and APIs and MVP data under \`almanac\`, look at all three views`);
  return driveMove(ctx, page, mvp, now);
}

export default function driveSaved(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
