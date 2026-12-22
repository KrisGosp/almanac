import { answered, apiRequests, requestCounts } from "../../../../../tests/support/requests.mjs";
import { comeOnline, setTabVisible } from "../../../../../tests/support/tab.mjs";

const second = 1000;
const minute = 60 * second;
const steps = [
  ["30 s", 30 * second],
  ["2 min", 2 * minute],
  ["10 min", 10 * minute],
];
const from21December = ["Cloudy, -1° to 6°", "Snow, -4° to 1°", "Snow, -6° to 0°", "Clear, -4° to 4°", "Clear, -2° to 7°", "Cloudy, 0° to 5°", "Rain, 3° to 7°"];
const from22December = ["Snow, -5° to -1°", "Cloudy, -6° to -1°", "Clear, -5° to 3°", "Clear, -3° to 6°", "Cloudy, -1° to 4°", "Rain, 2° to 6°", "Cloudy, 1° to 5°"];
const weekOf22December = ["Today Tue 22", "Wed 23", "Thu 24", "Fri 25", "Sat 26", "Sun 27", "Mon 28"];
const holidayUrl = (year) => `https://date.nager.at/api/v3/PublicHolidays/${year}/BG`;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const each = (n) => ({ forecast: n, holidays: n, quote: n });
const week = (page) => page.getByRole("list", { name: "This week" });
const nav = (page, view) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const today = (page, name) => week(page).getByRole("heading", { name: `Today ${name}` }).waitFor();
const line = (page, text) => week(page).getByText(text, { exact: true }).waitFor();
const unavailable = (page) => page.getByRole("status").filter({ hasText: "Forecast unavailable" });

async function look(page) {
  return page.evaluate(() => {
    const columns = [...document.querySelectorAll("li.day")];
    return {
      header: document.querySelector(".weather").textContent,
      status: [...document.querySelectorAll('[role="status"]')].map((element) => element.textContent),
      days: columns.map((column) => column.querySelector("h2").textContent),
      lines: columns.map((column) => column.querySelector(".forecast")?.textContent ?? null),
      holidays: [...document.querySelectorAll(".holiday")].map((element) => element.textContent),
      quote: document.querySelector(".habits-quote")?.textContent ?? null,
    };
  });
}

/** Opens a scenario with the clock standing still at the given Sofia time, once each API has answered. */
async function openAt(ctx, scenario, overrides, time) {
  const page = await ctx.open({ scenario, overrides });
  const requests = apiRequests(page);
  await page.clock.pauseAt(time);
  ctx.log(`- action: open ${ctx.url}/ with scenario ${scenario} ${JSON.stringify(overrides)}, the clock paused at ${time}`);
  await page.goto(ctx.url + "/");
  await week(page).getByRole("listitem").nth(6).waitFor();
  for (const list of Object.values(requests)) await answered(page, list, 1);
  const observe = async () => {
    const seen = { requests: await requestCounts(page, requests), ...(await look(page)) };
    ctx.log(`- observed: ${JSON.stringify(seen)}`);
    return seen;
  };
  return { page, requests, observe };
}

async function driveSteps(ctx, api, answers, shown) {
  ctx.log(`\n### ${api}: three 503 answers, then the data (christmas-week)`);
  const { page, requests, observe } = await openAt(ctx, "christmas-week", answers, "2026-12-21T09:01:00+02:00");
  const before = await observe();
  const counts = [];
  for (const [i, [name, wait]] of steps.entries()) {
    await answered(page, requests[api], i + 1);
    ctx.log(`- action: move the clock ${name}, with a stop 1 s before the end`);
    await page.clock.runFor(wait - second);
    const early = (await requestCounts(page, requests))[api];
    await page.clock.runFor(second);
    const late = (await requestCounts(page, requests))[api];
    ctx.log(`- observed: ${JSON.stringify({ oneSecondBefore: early, after: late })}`);
    counts.push(early, late);
  }
  await answered(page, requests[api], 4);
  const after = await observe();
  ctx.log("- action: move the clock 30 min, then an online event");
  await page.clock.runFor(30 * minute);
  await comeOnline(page);
  const later = await observe();
  return [
    [`${api}: no request 1 s before each step ends, and one after 30 s, 2 min and 10 min`, same(counts, [1, 2, 2, 3, 3, 4])],
    [`${api}: the data is missing before and shows after the fourth request`, !shown(before) && shown(after)],
    [`${api}: 30 more minutes and an online event add no request`, later.requests[api] === 4 && shown(later)],
  ];
}

async function driveLocal(ctx) {
  const checks = [];

  checks.push(
    ...(await driveSteps(ctx, "forecast", { openMeteo: [503, 503, 503, "open-meteo/2026-12-21.json"] }, (seen) => same(seen.lines, from21December) && seen.header === "Sofia, 1° and cloudy" && seen.status.length === 0)),
    ...(await driveSteps(ctx, "holidays", { nager: { 2026: [503, 503, 503, "nager/2026.json"] } }, (seen) => same(seen.holidays, ["Christmas Eve", "Christmas Day", "Second day of Christmas"]))),
    ...(await driveSteps(ctx, "quote", { dummyjson: [503, 503, 503, "dummyjson/quotes.json"] }, (seen) => seen.quote !== null)),
  );

  ctx.log("\n### online event and hidden tab (christmas-week, all three APIs answer 503)");
  const down = await openAt(ctx, "christmas-week", { openMeteo: 503, nager: 503, dummyjson: 503 }, "2026-12-21T09:01:00+02:00");
  ctx.log("- action: online event");
  await comeOnline(down.page);
  const online = await down.observe();
  for (const list of Object.values(down.requests)) await answered(down.page, list, 2);
  ctx.log("- action: hide the tab, an online event, move the clock 15 min");
  await setTabVisible(down.page, false);
  await comeOnline(down.page);
  await down.page.clock.runFor(15 * minute);
  const hidden = await down.observe();
  ctx.log("- action: show the tab");
  await setTabVisible(down.page, true);
  const shown = await down.observe();
  checks.push(
    ["online: one more request per API at once", same(online.requests, each(2))],
    ["hidden: no request in 15 min, also with an online event", same(hidden.requests, each(2))],
    ["hidden: one more request per API when the tab shows", same(shown.requests, each(3))],
  );

  ctx.log("\n### overnight, tab visible");
  const night = await openAt(ctx, "overnight", {}, "2026-12-21T23:59:30+02:00");
  ctx.log("- action: fast-forward 2 min, past Sofia midnight");
  await night.page.clock.fastForward("02:00");
  await line(night.page, from22December[0]);
  const morning = await night.observe();
  checks.push(["overnight: 7 columns from Today Tue 22, each with the new forecast, from 2 forecast requests", same(morning.days, weekOf22December) && same(morning.lines, from22December) && same(morning.requests, { ...each(1), forecast: 2 })]);

  ctx.log("\n### overnight, tab hidden");
  const away = await openAt(ctx, "overnight", {}, "2026-12-21T23:59:30+02:00");
  ctx.log("- action: hide the tab, fast-forward 2 min");
  await setTabVisible(away.page, false);
  await away.page.clock.fastForward("02:00");
  await today(away.page, "Tue 22");
  const asleep = await away.observe();
  ctx.log("- action: show the tab");
  await setTabVisible(away.page, true);
  await line(away.page, from22December[0]);
  const awake = await away.observe();
  checks.push(
    ["overnight hidden: 1 forecast request until the tab shows", asleep.requests.forecast === 1],
    ["overnight hidden: 2 forecast requests and 7 new forecasts once it shows", awake.requests.forecast === 2 && same(awake.lines, from22December)],
  );

  ctx.log("\n### the first request after midnight fails");
  const broken = await openAt(ctx, "overnight", { openMeteo: ["open-meteo/2026-12-21.json", 503, "open-meteo/2026-12-22.json"] }, "2026-12-21T23:59:30+02:00");
  ctx.log("- action: fast-forward 2 min");
  await broken.page.clock.fastForward("02:00");
  await unavailable(broken.page).waitFor();
  const failed = await broken.observe();
  await ctx.capture("midnight-failed");
  ctx.log("- action: move the clock 30 s");
  await broken.page.clock.runFor(30 * second);
  await line(broken.page, from22December[0]);
  const recovered = await broken.observe();
  await ctx.capture("midnight-recovered");
  checks.push(
    ["midnight failure: the six known forecasts stay and Mon 28 has none", same(failed.days, weekOf22December) && same(failed.lines, [...from21December.slice(1), null])],
    ["midnight failure: one Forecast unavailable line and the header Sofia", same(failed.status, ["Forecast unavailable"]) && failed.header === "Sofia"],
    ["midnight failure: 30 s later 7 new forecasts show and the line is gone", same(recovered.lines, from22December) && recovered.status.length === 0 && recovered.header === "Sofia, -2° and snow"],
  );

  ctx.log("\n### a forecast that failed before midnight");
  const past = await openAt(ctx, "overnight", { openMeteo: [503, "open-meteo/2026-12-22.json"] }, "2026-12-21T23:59:40+02:00");
  ctx.log("- action: fast-forward 21 s, past midnight and before the 30 s retry");
  await past.page.clock.fastForward("00:21");
  await line(past.page, from22December[0]);
  ctx.log("- action: move the clock 11 min, an online event, hide and show the tab");
  await past.page.clock.runFor(11 * minute);
  await comeOnline(past.page);
  await setTabVisible(past.page, false);
  await setTabVisible(past.page, true);
  const settled = await past.observe();
  checks.push(["past day: 2 forecast requests in all, so the failed one of 21 December is not repeated", settled.requests.forecast === 2 && same(settled.lines, from22December)]);

  ctx.log("\n### failed holidays and a view switch (christmas-week)");
  const views = await openAt(ctx, "christmas-week", { nager: { 2026: [503, "nager/2026.json"] } }, "2026-12-21T09:01:00+02:00");
  ctx.log("- action: open the Habits view, move the clock 15 min");
  await nav(views.page, "Habits").click();
  await views.page.getByRole("heading", { level: 1, name: "Habits" }).waitFor();
  await views.page.clock.runFor(15 * minute);
  const inHabits = await requestCounts(views.page, views.requests);
  ctx.log(`- observed: ${JSON.stringify({ requests: inHabits })}`);
  ctx.log("- action: open the Plan view");
  await nav(views.page, "Plan").click();
  await views.page.locator(".holiday").nth(2).waitFor();
  const back = await views.observe();
  checks.push(
    ["holidays: no request in 15 min in the Habits view", inHabits.holidays === 1],
    ["holidays: one request when the Plan view opens again, and three labels show", back.requests.holidays === 2 && back.holidays.length === 3],
  );
  return checks;
}

async function driveLive(ctx) {
  const page = await ctx.open();
  const requests = apiRequests(page);
  ctx.log(`- action: open ${ctx.url}/ with the real clock and APIs, and keep it open for 45 s`);
  await page.goto(ctx.url + "/");
  await week(page).getByRole("listitem").nth(6).waitFor();
  await page.waitForTimeout(45 * second);
  const answers = await Promise.all(
    Object.values(requests)
      .flat()
      .map(async (request) => ({ url: request.url(), status: (await request.response())?.status() ?? request.failure()?.errorText })),
  );
  const seen = await look(page);
  ctx.log(`- observed: ${JSON.stringify({ answers, ...seen })}`);
  await ctx.capture();
  const days = [0, 6].map((later) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia" }).format(Date.now() + later * 86_400_000));
  const years = [...new Set(days.map((day) => day.slice(0, 4)))];
  return [
    ["live: one forecast request and one quote request in 45 s", requests.forecast.length === 1 && requests.quote.length === 1],
    [`live: one holiday request for ${years.join(" and for ")}`, same(requests.holidays.map((request) => request.url()).sort(), years.map(holidayUrl))],
    ["live: every request was answered 200", answers.every(({ status }) => status === 200)],
    ["live: no Forecast unavailable line", seen.status.length === 0],
  ];
}

export default function driveRetry(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
