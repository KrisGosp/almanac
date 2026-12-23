const week = (page) => page.getByRole("list", { name: "This week" });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const christmas = [[], [], [], ["Christmas Eve"], ["Christmas Day"], ["Second day of Christmas"], []];
const longName = "Day of the Bulgarian Enlighteners, Teachers, Librarians and Community Centre Volunteers";
const duplicate = [[], [], [], ["Christmas Eve"], ["Christmas Day"], ["Second day of Christmas"], [longName]];
const newYear = [["Second day of Christmas"], [], [], [], [], [], ["New Year's Day"]];
const url = (year) => `https://date.nager.at/api/v3/PublicHolidays/${year}/BG`;

async function openWeek(ctx, scenario, overrides) {
  const page = await ctx.open(scenario ? { scenario, overrides } : {});
  const requests = [];
  page.on("request", (request) => request.url().startsWith("https://date.nager.at/") && requests.push(request));
  ctx.log(`- action: open ${ctx.url}/ ${scenario ? `with scenario ${scenario}${overrides ? ` ${JSON.stringify(overrides)}` : ""}` : "with the real clock and APIs"}`);
  await page.goto(ctx.url + "/");
  await week(page).getByRole("listitem").nth(6).waitFor();
  return { page, requests };
}

async function labels(page) {
  return week(page)
    .getByRole("listitem")
    .evaluateAll((items) => items.map((item) => [...item.querySelectorAll(".holiday")].map((label) => label.textContent)));
}

async function observe(page, requests) {
  return {
    labels: await labels(page),
    requests: requests.map((request) => request.url()).sort(),
    forecastLines: await week(page).getByRole("listitem").getByRole("paragraph").count(),
    status: await page.getByRole("status").allInnerTexts(),
  };
}

async function driveLocal(ctx) {
  const checks = [];

  const a = await openWeek(ctx, "christmas-week");
  await a.page.locator(".holiday").first().waitFor();
  const ok = await observe(a.page, a.requests);
  ctx.log(`- observed: ${JSON.stringify(ok)}`);
  await ctx.capture();
  checks.push(
    ["christmas-week labels sit on Thu 24, Fri 25 and Sat 26 with the Nager names", same(ok.labels, christmas)],
    ["christmas-week made one request, for 2026", same(ok.requests, [url(2026)])],
  );

  const d = await openWeek(ctx, "christmas-week", { nager: "nager/duplicate-2026.json" });
  await d.page.locator(".holiday").first().waitFor();
  const dup = await observe(d.page, d.requests);
  ctx.log(`- observed: ${JSON.stringify(dup)}`);
  await ctx.capture("duplicate");
  checks.push(["duplicate names: Christmas Day twice on 25 and one long name twice on 27 show one label each", same(dup.labels, duplicate)]);

  const b = await openWeek(ctx, "new-year-week");
  await b.page.locator(".holiday").nth(1).waitFor();
  const ny = await observe(b.page, b.requests);
  ctx.log(`- observed: ${JSON.stringify(ny)}`);
  checks.push(
    ["new-year-week labels Second day of Christmas on 26 and New Year's Day on 1", same(ny.labels, newYear)],
    ["new-year-week made one request for 2026 and one for 2027", same(ny.requests, [url(2026), url(2027)])],
  );

  const f = await openWeek(ctx, "new-year-week", { nager: "fail" });
  await f.page.getByRole("listitem").first().getByRole("paragraph").waitFor();
  const statuses = await Promise.all(f.requests.map(async (request) => (await request.response())?.status()));
  const bad = { ...(await observe(f.page, f.requests)), statuses };
  ctx.log(`- observed: ${JSON.stringify(bad)}`);
  checks.push(
    ["fail: one request for 2026 and one for 2027, both answered 500", same(bad.requests, [url(2026), url(2027)]) && same(bad.statuses, [500, 500])],
    ["fail: no label shows, the 7 forecast lines stay and no status line shows", bad.labels.every((l) => l.length === 0) && bad.forecastLines === 7 && bad.status.length === 0],
  );

  const h = await openWeek(ctx, "christmas-week", { nager: "hang" });
  await h.page.getByRole("listitem").first().getByRole("paragraph").waitFor();
  ctx.log("- action: fast-forward the clock 9 seconds, past the 8 second timeout");
  await h.page.clock.fastForward("00:09");
  const hung = await observe(h.page, h.requests);
  ctx.log(`- observed: ${JSON.stringify(hung)}`);
  checks.push(["hang: no label shows after 9 seconds, 7 forecast lines stay and no status line shows", hung.labels.every((l) => l.length === 0) && hung.forecastLines === 7 && hung.status.length === 0]);
  return checks;
}

async function driveLive(ctx) {
  const { page } = await openWeek(ctx);
  const days = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia" }).format(Date.now() + i * 86_400_000));
  const names = new Map(days.map((day) => [day, []]));
  for (const year of new Set(days.map((day) => day.slice(0, 4)))) {
    const response = await fetch(url(year), { signal: AbortSignal.timeout(15_000) });
    for (const { date, name } of await response.json()) names.get(date)?.push(name);
  }
  const expected = days.map((day) => [...new Set(names.get(day))]);
  let shown = await labels(page);
  for (let wait = 0; wait < 20 && !same(shown, expected); wait++) {
    await page.waitForTimeout(500);
    shown = await labels(page);
  }
  ctx.log(`- observed: ${JSON.stringify({ expected, shown })}`);
  await ctx.capture();
  return [["every holiday of the week is labelled on its day", same(shown, expected)]];
}

export default function driveHolidays(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
