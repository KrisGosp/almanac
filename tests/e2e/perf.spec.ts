import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { devices, expect, test, type Page, type Response } from "@playwright/test";
import { dayIn, weekFrom } from "../../src/domain/dates";
import { savedWith } from "../support/almanac";
import { seedSaved, stubApis } from "../support/stub-apis.mjs";

const budget = 190_000;
const allowedGrowth = 25_000;
const mainBytes = process.env.PERF_MAIN_BYTES;
const forecastFixture = JSON.parse(readFileSync(new URL("../../fixtures/open-meteo/2026-12-21.json", import.meta.url), "utf8"));
const quotesFixture = fileURLToPath(new URL("../../fixtures/dummyjson/quotes.json", import.meta.url));
const forecastLine = /^(Clear|Cloudy|Rain|Snow), -?\d+° to -?\d+°$/;
const todayInSofia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now());

async function stubNager(page: Page) {
  await page.route("https://date.nager.at/**", (route) => {
    const year = new URL(route.request().url()).pathname.match(/\/(\d{4})\//)?.[1];
    const file = fileURLToPath(new URL(`../../fixtures/nager/${year}.json`, import.meta.url));
    const headers = { "access-control-allow-origin": "*" };
    if (year && existsSync(file)) return route.fulfill({ path: file, contentType: "application/json", headers });
    return route.fulfill({ body: "[]", contentType: "application/json", headers });
  });
}

async function stubForecast(page: Page) {
  await page.route("https://api.open-meteo.com/**", (route) =>
    route.fulfill({
      json: { ...forecastFixture, daily: { ...forecastFixture.daily, time: weekFrom(dayIn("Europe/Sofia", Date.now())) } },
      headers: { "access-control-allow-origin": "*" },
    }),
  );
}

async function stubQuotes(page: Page, answer: "answered" | "held" = "answered") {
  await page.route("https://dummyjson.com/**", (route) =>
    answer === "held" ? undefined : route.fulfill({ path: quotesFixture, contentType: "application/json", headers: { "access-control-allow-origin": "*" } }),
  );
}

test("the scripts / loads stay within the byte budget", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  expect(mainBytes === undefined || /^\d+$/.test(mainBytes), `PERF_MAIN_BYTES must be a whole number, got ${mainBytes}`).toBe(true);
  const limit = mainBytes === undefined ? budget : Math.min(budget, Number(mainBytes) + allowedGrowth);

  await stubForecast(page);
  await stubNager(page);
  await stubQuotes(page);
  const scripts: Response[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") scripts.push(response);
  });

  await page.goto("/", { waitUntil: "networkidle" });

  expect(scripts.length).toBeGreaterThan(0);
  const sizes = await Promise.all(scripts.map(async (response) => gzipSync(await response.body()).length));
  const total = sizes.reduce((sum, size) => sum + size, 0);
  console.log(`perf: ${scripts.length} scripts, ${total} gzipped bytes, limit ${limit}`);
  expect(total).toBeLessThanOrEqual(limit);
});

for (const quotes of ["answered", "held"] as const) {
  test(`7 day columns show within 1,000 ms of navigation start, median of 5 fresh loads, with the quote route ${quotes}`, async ({ browser, baseURL }, testInfo) => {
    test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
    const times: number[] = [];
    const requestCounts: number[] = [];
    const quoteCounts: number[] = [];
    const forecastStarts: string[] = [];
    for (let load = 0; load < 5; load++) {
      const context = await browser.newContext({ ...devices["Desktop Chrome"], baseURL });
      const page = await context.newPage();
      await stubForecast(page);
      await stubNager(page);
      await stubQuotes(page, quotes);
      let requests = 0;
      let quoteRequests = 0;
      page.on("request", (request) => {
        const host = new URL(request.url()).hostname;
        if (host === "api.open-meteo.com") requests++;
        if (host === "dummyjson.com") quoteRequests++;
      });
      const forecastAnswer = page.waitForResponse("https://api.open-meteo.com/**");
      await page.goto("/", { waitUntil: "commit" });
      const shown = await page.waitForFunction(
        () => {
          const week = document.querySelector('ol[aria-label="This week"]');
          const visible = week ? [...week.querySelectorAll(":scope > li")].filter((column) => column.checkVisibility()) : [];
          return visible.length === 7 && performance.now();
        },
        undefined,
        { polling: "raf" },
      );
      times.push(Math.round((await shown.jsonValue()) as number));
      const columns = page.getByRole("list", { name: "This week" }).getByRole("listitem");
      await expect(columns.filter({ has: page.getByRole("paragraph").filter({ hasText: forecastLine }) })).toHaveCount(7);
      forecastStarts.push((await (await forecastAnswer).json()).daily.time[0]);
      await expect(page.locator(".habits-quote")).toHaveCount(quotes === "answered" ? 1 : 0);
      requestCounts.push(requests);
      quoteCounts.push(quoteRequests);
      await context.close();
    }
    const median = [...times].sort((a, b) => a - b)[2];
    console.log(`perf: quote route ${quotes}, 7 columns visible at ${times.join(", ")} ms after navigation start, median ${median} ms, limit 1000; Open-Meteo requests per load ${requestCounts.join(", ")}, limit 1; forecast starts on ${forecastStarts.join(", ")}`);
    console.log(`perf: quote requests per load ${quoteCounts.join(", ")}, limit 1`);
    expect(forecastStarts).toEqual(Array(5).fill(todayInSofia()));
    expect(median).toBeLessThanOrEqual(1000);
    expect(Math.max(...requestCounts)).toBeLessThanOrEqual(1);
    expect(quoteCounts).toEqual([1, 1, 1, 1, 1]);
  });
}

test("in new-year-week each of two loads asks Nager.Date once for 2026 and once for 2027", async ({ page }) => {
  const bothYears = ["https://date.nager.at/api/v3/PublicHolidays/2026/BG", "https://date.nager.at/api/v3/PublicHolidays/2027/BG"];
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "date.nager.at") requests.push(request.url());
  });
  await stubApis(page, "new-year-week");

  await page.goto("/");
  await expect(page.locator(".holiday")).toHaveCount(2);
  expect(requests.splice(0).sort()).toEqual(bothYears);

  await page.reload();
  await expect(page.locator(".holiday")).toHaveCount(2);
  expect(requests.splice(0).sort()).toEqual(bothYears);
});

test("with 200 tasks saved, each of 20 adds shows in its column within 100 ms of Enter", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  const today = dayIn("Europe/Sofia", Date.now());
  const week = weekFrom(today);
  const saved = savedWith(Array.from({ length: 200 }, (_, index) => ({ title: `Saved task number ${index + 1}`, day: week[index % 7] })));
  await stubForecast(page);
  await stubNager(page);
  await stubQuotes(page);
  await seedSaved(page, saved);
  await page.goto("/");
  const input = page.getByRole("textbox", { name: /^Add a task, / }).first();
  await expect(page.getByRole("checkbox")).toHaveCount(200);

  await page.evaluate(() => {
    const w = window as unknown as { enterAt: number; shownAt: number[] };
    w.shownAt = [];
    addEventListener("keydown", (event) => event.key === "Enter" && (w.enterAt = performance.now()), true);
    new MutationObserver(() => {
      if (w.enterAt && document.querySelectorAll("input[type=checkbox]").length > 200 + w.shownAt.length) {
        w.shownAt.push(performance.now() - w.enterAt);
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  for (let add = 0; add < 20; add++) {
    await input.fill(`Perf task ${add}`);
    await input.press("Enter");
    await expect(page.getByRole("checkbox")).toHaveCount(201 + add);
  }
  const times = await page.evaluate(() => (window as unknown as { shownAt: number[] }).shownAt);
  expect(times).toHaveLength(20);
  const rounded = times.map((time) => Math.round(time * 10) / 10);
  console.log(`perf: 20 adds with 200 tasks, Enter to new task in column: ${rounded.join(", ")} ms, max ${Math.max(...rounded)} ms, limit 100`);
  expect(Math.max(...times)).toBeLessThanOrEqual(100);
});

test("with 10 habits saved, each of 20 cell clicks changes its aria-pressed within 100 ms", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  const today = dayIn("Europe/Sofia", Date.now());
  const saved = { ...savedWith([]), habits: Array.from({ length: 10 }, (_, index) => ({ id: `habit-${index}`, name: `Perf habit ${index + 1}`, doneDays: [] })) };
  await stubForecast(page);
  await stubNager(page);
  await stubQuotes(page);
  await seedSaved(page, saved);
  await page.goto("/");
  const habits = page.getByRole("list", { name: "Habits" });
  await expect(habits.getByRole("listitem")).toHaveCount(10);
  const cells = habits.locator("button.habit-cell");
  await expect(cells).toHaveCount(280);

  await page.evaluate(() => {
    const w = window as unknown as { clickAt: number; pressedAfter: number[] };
    w.pressedAfter = [];
    addEventListener("click", () => (w.clickAt = performance.now()), true);
    new MutationObserver((records) => {
      if (records.some((record) => record.type === "attributes" && record.attributeName === "aria-pressed")) w.pressedAfter.push(performance.now() - w.clickAt);
    }).observe(document.body, { attributes: true, attributeFilter: ["aria-pressed"], subtree: true });
  });
  for (let click = 0; click < 20; click++) {
    await cells.nth(click * 13 + 5).click();
    await expect(habits.locator('button[aria-pressed="true"]')).toHaveCount(click + 1);
  }
  const times = await page.evaluate(() => (window as unknown as { pressedAfter: number[] }).pressedAfter);
  expect(times).toHaveLength(20);
  const rounded = times.map((time) => Math.round(time * 10) / 10);
  console.log(`perf: 20 habit cell clicks with 10 habits on ${today}, click to aria-pressed change: ${rounded.join(", ")} ms, max ${Math.max(...rounded)} ms, limit 100`);
  expect(Math.max(...times)).toBeLessThanOrEqual(100);
});

test("with the real clock, the shown time stays within 1 s of 25:00 minus the real elapsed time, sampled every second for 60 s", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  test.setTimeout(120_000);
  const today = dayIn("Europe/Sofia", Date.now());
  await stubForecast(page);
  await stubNager(page);
  await stubQuotes(page);
  await seedSaved(page, savedWith([{ title: "Perf focus", day: today }]));
  await page.goto("/");
  await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: "Focus", exact: true }).click();
  await page.getByRole("combobox", { name: "Task" }).selectOption({ label: "Perf focus" });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();

  const gaps = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const { startedAtMs } = JSON.parse(localStorage.getItem("almanac.v2")!).timer;
        const samples: number[] = [];
        const id = setInterval(() => {
          const [minutes, seconds] = document.querySelector('[role="timer"]')!.textContent!.split(":").map(Number);
          samples.push(Math.abs(minutes * 60 + seconds - (1500 - (Date.now() - startedAtMs) / 1000)));
          if (samples.length === 60) {
            clearInterval(id);
            resolve(samples);
          }
        }, 1000);
      }),
  );
  const largest = Math.max(...gaps);
  console.log(`perf: timer gap over 60 samples, 1 s apart, real clock: max ${largest.toFixed(3)} s, mean ${(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length).toFixed(3)} s, limit 1`);
  expect(gaps).toHaveLength(60);
  expect(largest).toBeLessThanOrEqual(1);
});
