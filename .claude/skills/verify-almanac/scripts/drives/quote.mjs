import { readFileSync } from "node:fs";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const nav = (page, view) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const hydrated = (page) => page.getByRole("heading", { level: 1, name: /^Week of / }).waitFor();
const button = (page, name) => page.getByRole("button", { name, exact: true });
const line = (page) => page.locator(".habits-quote");
const tasksOn = (page, day) => page.getByRole("list", { name: `Tasks, ${day}` }).getByRole("listitem");
const unavailable = (page) => page.getByRole("status").filter({ hasText: "Forecast unavailable" });

const { quotes } = JSON.parse(readFileSync(new URL("../../../../../fixtures/dummyjson/quotes.json", import.meta.url), "utf8"));
const lineOf = ({ quote, author }) => `“${quote}” ${author}`;
const on21December = lineOf(quotes[3]);
const on22December = lineOf(quotes[4]);
const quotesUrl = "https://dummyjson.com/quotes?limit=0";

const saved = {
  version: 1,
  tasks: [
    { id: "cards", title: "Send Christmas cards", day: "2026-12-21", done: false },
    { id: "tree", title: "Buy the tree", day: "2026-12-22", done: false },
  ],
  habits: [{ id: "walk", name: "Walk", doneDays: ["2026-12-18", "2026-12-19", "2026-12-20"] }],
  timer: { kind: "running", taskId: "cards", startedAtMs: Date.parse("2026-12-21T08:53:42+02:00"), bankedMs: 0 },
  sessions: [{ taskId: "cards", endedAtMs: Date.parse("2026-12-21T08:40:00+02:00"), minutes: 25 }],
};

async function openPlan(ctx, scenario, options) {
  const page = await ctx.open(scenario ? { scenario, ...options } : {});
  const requests = [];
  page.on("request", (request) => request.url().startsWith("https://dummyjson.com/") && requests.push(request.url()));
  ctx.log(`- action: open ${ctx.url}/ ${scenario ? `with scenario ${scenario}${options?.overrides ? ` ${JSON.stringify(options.overrides)}` : ""}` : "with the real clock and APIs"}`);
  await page.goto(ctx.url + "/");
  await hydrated(page);
  return { page, requests };
}

async function look(page) {
  return page.evaluate(() => ({
    quote: [...document.querySelectorAll(".habits-quote")].map((element) => element.textContent),
    columns: document.querySelectorAll('ol[aria-label="This week"] > li').length,
    holidays: [...document.querySelectorAll(".holiday")].map((element) => element.textContent),
    status: [...document.querySelectorAll('[role="status"]')].map((element) => element.textContent),
    panelHeading: document.querySelector(".habits-panel h2")?.textContent,
  }));
}

const panelShows = (seen) => seen.panelHeading === "Habits, last four weeks";
const planIsBare = (seen) => seen.columns === 7 && seen.holidays.length === 0 && seen.quote.length === 0 && panelShows(seen);

async function captureViews(ctx, page) {
  await nav(page, "Habits").click();
  await page.getByRole("heading", { level: 1, name: "Habits" }).waitFor();
  const inHabits = await line(page).count();
  await ctx.capture("habits");
  await nav(page, "Focus").click();
  await page.getByRole("heading", { level: 1, name: "Focus" }).waitFor();
  await ctx.capture("focus");
  await nav(page, "Plan").click();
  await line(page).waitFor();
  await ctx.capture("plan");
  return inHabits;
}

async function exercisePage(ctx, page, label) {
  const errand = `Errand ${label}`;
  const letters = `Letters ${label}`;
  const habit = `Read ${label}`;
  const plan = await look(page);

  ctx.log(`- action: add \`${errand}\` and \`${letters}\` to Mon 21, tick the first, move the second to Thu 24`);
  const field = page.getByRole("textbox", { name: "Add a task, Monday 21 December" });
  for (const title of [errand, letters]) {
    await field.fill(title);
    await field.press("Enter");
  }
  await page.getByRole("checkbox", { name: errand }).check();
  await tasksOn(page, "Monday 21 December").filter({ hasText: letters }).getByRole("combobox", { name: "Move to day" }).selectOption({ label: "Thu 24" });
  await tasksOn(page, "Thursday 24 December").filter({ hasText: letters }).waitFor();
  const ticked = await page.getByRole("checkbox", { name: errand }).isChecked();
  const leftOnMonday = await tasksOn(page, "Monday 21 December").filter({ hasText: letters }).count();

  ctx.log(`- action: Habits view, add \`${habit}\`, tick 21 December, open the Plan view`);
  await nav(page, "Habits").click();
  const habitField = page.getByRole("textbox", { name: "Add a habit" });
  await habitField.fill(habit);
  await habitField.press("Enter");
  const today = button(page, `${habit}, today`);
  await today.click();
  await nav(page, "Plan").click();
  await hydrated(page);
  const pressedInPlan = await button(page, `${habit}, Mon 21 December`).getAttribute("aria-pressed");

  ctx.log(`- action: Focus view, choose \`${letters}\`, Start, fast-forward 2 s, Pause, fast-forward 2 s, Reset, open the Plan view`);
  await nav(page, "Focus").click();
  await page.getByRole("combobox", { name: "Task" }).selectOption({ label: letters });
  await button(page, "Start").click();
  await button(page, "Pause").waitFor();
  await page.clock.fastForward("00:02");
  await page.getByText("24:58", { exact: true }).waitFor();
  const running = await page.getByRole("timer").innerText();
  await button(page, "Pause").click();
  await button(page, "Start").waitFor();
  await page.clock.fastForward("00:02");
  const paused = await page.getByRole("timer").innerText();
  await button(page, "Reset").click();
  await nav(page, "Plan").click();
  await hydrated(page);

  const after = await look(page);
  ctx.log(`- observed: ${JSON.stringify({ plan, ticked, leftOnMonday, pressedInPlan, running, paused, after })}`);
  return [
    [`${label}: 7 columns, no holiday label, no quote line, and the habits panel shows`, planIsBare(plan) && planIsBare(after)],
    [`${label}: a task can be added, ticked and moved`, ticked && leftOnMonday === 0],
    [`${label}: a habit can be added and ticked, and the Plan panel shows it`, pressedInPlan === "true"],
    [`${label}: the timer counts down to 24:58 and stays there when paused`, running === "24:58" && paused === "24:58"],
  ];
}

async function driveLocal(ctx) {
  const checks = [];
  const observe = async (page, extra) => {
    const seen = { ...(await look(page)), ...extra };
    ctx.log(`- observed: ${JSON.stringify(seen)}`);
    return seen;
  };

  ctx.log("\n### the quote of 21 December (christmas-week)");
  const a = await openPlan(ctx, "christmas-week", { saved });
  await line(a.page).waitFor();
  let seen = await observe(a.page, { requests: [...a.requests] });
  checks.push(["christmas-week: the line is the fixture quote for 2026-12-21, from one request", same(seen.quote, [on21December]) && same(seen.requests, [quotesUrl])]);
  ctx.log("- action: open the Habits, Focus and Plan views, one screenshot each");
  const inHabits = await captureViews(ctx, a.page);
  seen = await observe(a.page, { quoteLinesInHabitsView: inHabits, requests: [...a.requests] });
  checks.push(["views: no quote line in the Habits view, the same line back in the Plan view, no new request", inHabits === 0 && same(seen.quote, [on21December]) && seen.requests.length === 1]);

  ctx.log("\n### reload (christmas-week), then midnight (before-midnight)");
  ctx.log("- action: reload");
  await a.page.reload();
  await line(a.page).waitFor();
  seen = await observe(a.page);
  checks.push(["reload: the line is unchanged", same(seen.quote, [on21December])]);
  const b = await openPlan(ctx, "before-midnight");
  await line(b.page).waitFor();
  const before = await observe(b.page);
  ctx.log("- action: fast-forward 1 minute, past Sofia midnight");
  await b.page.clock.fastForward("01:00");
  await b.page.getByText(on22December, { exact: true }).waitFor();
  const width = await b.page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, window: innerWidth }));
  seen = await observe(b.page, { requests: [...b.requests], width });
  checks.push(
    ["midnight: the line changes to the next fixture quote with no new request", same(before.quote, [on21December]) && same(seen.quote, [on22December]) && same(seen.requests, [quotesUrl])],
    ["midnight: the long quote does not widen the page", width.scroll <= width.window],
  );

  ctx.log("\n### quotes fail, then hang (christmas-week)");
  for (const response of ["fail", "hang"]) {
    const { page, requests } = await openPlan(ctx, "christmas-week", { overrides: { dummyjson: response } });
    await page.locator(".holiday").nth(2).waitFor();
    seen = await observe(page, { requests: [...requests] });
    checks.push([`quotes ${response}: no quote line, and the habits panel shows`, seen.quote.length === 0 && panelShows(seen) && seen.requests.length === 1]);
    if (response === "hang") {
      ctx.log("- action: fast-forward 9 seconds, past the 8 second timeout");
      await page.clock.fastForward("00:09");
      seen = await observe(page);
      checks.push(["quotes hang, after 9 seconds: still no quote line, and the habits panel shows", seen.quote.length === 0 && panelShows(seen)]);
    }
  }

  ctx.log("\n### all three APIs fail, then all three hang (christmas-week)");
  for (const response of ["fail", "hang"]) {
    const { page } = await openPlan(ctx, "christmas-week", { overrides: { openMeteo: response, nager: response, dummyjson: response } });
    ctx.log("- action: pause the mocked clock");
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    if (response === "fail") {
      await unavailable(page).waitFor();
      checks.push(...(await exercisePage(ctx, page, "all fail")));
      continue;
    }
    checks.push(...(await exercisePage(ctx, page, "all hang")));
    const early = await unavailable(page).count();
    ctx.log("- action: fast-forward 9 seconds, past the 8 second timeout");
    await page.clock.fastForward("00:09");
    await unavailable(page).waitFor();
    ctx.log(`- observed: ${JSON.stringify({ unavailableBefore: early, unavailableAfter: await unavailable(page).count() })}`);
    checks.push(["all hang: the first round ran before the timeout, the second after it", early === 0]);
    checks.push(...(await exercisePage(ctx, page, "all hang, after 9 seconds")));
  }
  return checks;
}

async function driveLive(ctx) {
  const { page, requests } = await openPlan(ctx);
  const savedText = () => page.evaluate(() => localStorage.getItem("almanac.v2"));
  const before = await savedText();
  await line(page).waitFor({ timeout: 10_000 });
  const first = await line(page).innerText();
  const firstRequests = requests.length;
  ctx.log("- action: open the Habits, Focus and Plan views, one screenshot each, then reload");
  await captureViews(ctx, page);
  await page.reload();
  await line(page).waitFor({ timeout: 10_000 });
  const second = await line(page).innerText();
  const after = await savedText();
  ctx.log(`- observed: ${JSON.stringify({ first, second, firstRequests, before, after })}`);
  return [
    ["live: a quote and its author show, from one request", /^“.*\S.*” \S/s.test(first) && firstRequests === 1],
    ["live: the line is the same after a reload", second === first],
    ["live: `almanac.v2` holds the same text before and after the views and the reload", before !== null && after === before],
  ];
}

export default function driveQuote(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
