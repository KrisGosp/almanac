import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { answered, apiRequests, requestCounts, type ApiRequests } from "../support/requests.mjs";
import { consoleErrors, stubApis, type ApiResponses } from "../support/stub-apis.mjs";
import { comeOnline, setTabVisible } from "../support/tab.mjs";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const second = 1000;
const minute = 60 * second;
const { quotes }: { quotes: { quote: string; author: string }[] } = JSON.parse(readFileSync(new URL("../../fixtures/dummyjson/quotes.json", import.meta.url), "utf8"));

const columns = (page: Page) => page.locator("li.day");
const headings = (page: Page) => page.getByRole("list", { name: "This week" }).getByRole("heading");
const forecastLines = (page: Page) => columns(page).getByRole("paragraph");
const weather = (page: Page) => page.getByRole("banner").getByText(/^Sofia/);
const unavailable = (page: Page) => page.getByText("Forecast unavailable");
const labels = (page: Page) => page.locator(".holiday");
const quote = (page: Page) => page.locator(".habits-quote");
const tab = (page: Page, view: "Plan" | "Habits") => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });

const from21December = ["Cloudy, -1° to 6°", "Snow, -4° to 1°", "Snow, -6° to 0°", "Clear, -4° to 4°", "Clear, -2° to 7°", "Cloudy, 0° to 5°", "Rain, 3° to 7°"];
const from22December = ["Snow, -5° to -1°", "Cloudy, -6° to -1°", "Clear, -5° to 3°", "Clear, -3° to 6°", "Cloudy, -1° to 4°", "Rain, 2° to 6°", "Cloudy, 1° to 5°"];
const weekOf22December = ["Today Tue 22", "Wed 23", "Thu 24", "Fri 25", "Sat 26", "Sun 27", "Mon 28"];

const allApis = (n: number) => ({ forecast: n, holidays: n, quote: n });
const allFail: ApiResponses = { openMeteo: 503, nager: 503, dummyjson: 503 };

async function allAnswered(page: Page, requests: ApiRequests, n: number) {
  for (const list of Object.values(requests)) await answered(page, list, n);
}

/** Opens the page and waits for the first answer of each API. The mocked clock stands still, so it moves only when a test moves it. */
async function open(page: Page, scenario: string, overrides: ApiResponses, clock = "2026-12-21T09:01:00+02:00") {
  const requests = apiRequests(page);
  await stubApis(page, scenario, overrides);
  await page.clock.pauseAt(clock);
  await page.goto("/");
  await expect(columns(page)).toHaveCount(7);
  await allAnswered(page, requests, 1);
  return requests;
}

const retried: { api: keyof ApiRequests; answers: ApiResponses; missing: (page: Page) => Promise<void>; shown: (page: Page) => Promise<void> }[] = [
  {
    api: "forecast",
    answers: { openMeteo: [503, 503, 503, "open-meteo/2026-12-21.json"] },
    missing: async (page) => {
      await expect(unavailable(page)).toHaveCount(1);
      await expect(weather(page)).toHaveText("Sofia");
      await expect(forecastLines(page)).toHaveCount(0);
    },
    shown: async (page) => {
      await expect(forecastLines(page)).toHaveText(from21December);
      await expect(weather(page)).toHaveText("Sofia, 1° and cloudy");
      await expect(unavailable(page)).toHaveCount(0);
    },
  },
  {
    api: "holidays",
    answers: { nager: { "2026": [503, 503, 503, "nager/2026.json"] } },
    missing: (page) => expect(labels(page)).toHaveCount(0),
    shown: (page) => expect(labels(page)).toHaveText(["Christmas Eve", "Christmas Day", "Second day of Christmas"]),
  },
  {
    api: "quote",
    answers: { dummyjson: [503, 503, 503, "dummyjson/quotes.json"] },
    missing: (page) => expect(quote(page)).toHaveCount(0),
    shown: (page) => expect(quote(page)).toHaveText(`“${quotes[3].quote}” ${quotes[3].author}`),
  },
];

for (const { api, answers, missing, shown } of retried) {
  test(`${api}: three 503 answers are followed by a try after 30 s, 2 min and 10 min, then the data shows and nothing more is asked`, async ({ page }) => {
    const requests = await open(page, "christmas-week", answers);
    for (const [failures, wait] of [[1, 30 * second], [2, 2 * minute], [3, 10 * minute]]) {
      await answered(page, requests[api], failures);
      await missing(page);
      await page.clock.runFor(wait - second);
      expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), [api]: failures });
      await page.clock.runFor(second);
      expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), [api]: failures + 1 });
    }
    await shown(page);

    await page.clock.runFor(30 * minute);
    await comeOnline(page);
    expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), [api]: 4 });
    await shown(page);
  });
}

test("after a fourth 503 the fifth request comes 10 min later, not before", async ({ page }) => {
  const requests = await open(page, "christmas-week", allFail);
  for (const [failures, wait] of [[1, 30 * second], [2, 2 * minute], [3, 10 * minute]]) {
    await allAnswered(page, requests, failures);
    await page.clock.runFor(wait);
  }
  await allAnswered(page, requests, 4);
  await page.clock.runFor(10 * minute - second);
  expect(await requestCounts(page, requests)).toEqual(allApis(4));
  await page.clock.runFor(second);
  expect(await requestCounts(page, requests)).toEqual(allApis(5));
});

test("an online event starts one request at once, which counts as a step, and none while the tab is hidden", async ({ page }) => {
  const requests = await open(page, "christmas-week", allFail);
  await page.clock.runFor(10 * second);

  await comeOnline(page);
  expect(await requestCounts(page, requests)).toEqual(allApis(2));
  await allAnswered(page, requests, 2);
  await page.clock.runFor(2 * minute - second);
  expect(await requestCounts(page, requests)).toEqual(allApis(2));
  await page.clock.runFor(second);
  expect(await requestCounts(page, requests)).toEqual(allApis(3));
  await allAnswered(page, requests, 3);

  await setTabVisible(page, false);
  await comeOnline(page);
  expect(await requestCounts(page, requests)).toEqual(allApis(3));
});

test("a hidden tab asks nothing for 15 min, then starts one request when it shows", async ({ page }) => {
  const requests = await open(page, "christmas-week", { openMeteo: [503, "open-meteo/2026-12-21.json"], nager: 503, dummyjson: 503 });

  await setTabVisible(page, false);
  await page.clock.runFor(15 * minute);
  expect(await requestCounts(page, requests)).toEqual(allApis(1));

  await setTabVisible(page, true);
  await expect(forecastLines(page)).toHaveText(from21December);
  expect(await requestCounts(page, requests)).toEqual(allApis(2));
});

test("a request in flight starts no second one, and Forecast unavailable stays while a retry is in flight", async ({ page }) => {
  const requests = await open(page, "christmas-week", { openMeteo: [503, "hang"], nager: [503, "hang"], dummyjson: [503, "hang"] });
  await comeOnline(page);
  expect(await requestCounts(page, requests)).toEqual(allApis(2));

  await comeOnline(page);
  await setTabVisible(page, false);
  await setTabVisible(page, true);
  expect(await requestCounts(page, requests)).toEqual(allApis(2));
  await expect(unavailable(page)).toHaveCount(1);
});

test("holidays that failed are not asked for in the Habits view, and once at once when the Plan view opens again", async ({ page }) => {
  const requests = await open(page, "christmas-week", { nager: 503 });

  await tab(page, "Habits").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Habits");
  await page.clock.runFor(15 * minute);
  expect(await requestCounts(page, requests)).toEqual(allApis(1));

  await tab(page, "Plan").click();
  await expect(columns(page)).toHaveCount(7);
  await answered(page, requests.holidays, 2);
  await page.clock.runFor(2 * minute - second);
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), holidays: 2 });
  await page.clock.runFor(second);
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), holidays: 3 });
});

test("a tab left open overnight shows 7 forecasts from one new request", async ({ page }) => {
  const requests = await open(page, "overnight", {}, "2026-12-21T23:59:30+02:00");

  await page.clock.fastForward("02:00");

  await expect(headings(page)).toHaveText(weekOf22December);
  await expect(forecastLines(page)).toHaveText(from22December);
  await expect(weather(page)).toHaveText("Sofia, -2° and snow");
  await expect(unavailable(page)).toHaveCount(0);
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 2 });
});

test("a tab hidden across midnight asks for the new day's forecast only when it shows", async ({ page }) => {
  const requests = await open(page, "overnight", {}, "2026-12-21T23:59:30+02:00");

  await setTabVisible(page, false);
  await page.clock.fastForward("02:00");
  await expect(headings(page)).toHaveText(weekOf22December);
  expect(await requestCounts(page, requests)).toEqual(allApis(1));

  await setTabVisible(page, true);
  await expect(forecastLines(page)).toHaveText(from22December);
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 2 });
});

test("when the request after midnight fails, the six known forecasts stay until a retry brings all seven", async ({ page }) => {
  const requests = await open(page, "overnight", { openMeteo: ["open-meteo/2026-12-21.json", "hang", "open-meteo/2026-12-22.json"] }, "2026-12-21T23:59:30+02:00");

  await page.clock.fastForward("02:00");
  await expect(headings(page)).toHaveText(weekOf22December);
  await expect(forecastLines(page)).toHaveText(from21December.slice(1));
  await expect(columns(page).last().getByRole("paragraph")).toHaveCount(0);
  await expect(weather(page)).toHaveText("Sofia, 1° and cloudy");
  await expect(unavailable(page)).toHaveCount(0);

  await page.clock.runFor(8 * second);
  await expect(unavailable(page)).toHaveCount(1);
  await expect(page.getByRole("status")).toHaveCount(1);
  await expect(forecastLines(page)).toHaveText(from21December.slice(1));
  await expect(columns(page).last().getByRole("paragraph")).toHaveCount(0);
  await expect(weather(page)).toHaveText("Sofia");
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 2 });

  await page.clock.runFor(30 * second);
  await expect(forecastLines(page)).toHaveText(from22December);
  await expect(unavailable(page)).toHaveCount(0);
  await expect(weather(page)).toHaveText("Sofia, -2° and snow");
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 3 });
});

test("a failed forecast of a past day is not asked for again after midnight", async ({ page }) => {
  const requests = await open(page, "overnight", { openMeteo: [503, "open-meteo/2026-12-22.json"] }, "2026-12-21T23:59:40+02:00");

  await page.clock.fastForward("00:21");
  await expect(forecastLines(page)).toHaveText(from22December);
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 2 });

  await page.clock.runFor(11 * minute);
  await comeOnline(page);
  await setTabVisible(page, false);
  await setTabVisible(page, true);
  expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 2 });
});

const wakes: { how: string; wake: (page: Page) => Promise<void> }[] = [
  { how: "the tab shows", wake: async (page) => void (await setTabVisible(page, false), await setTabVisible(page, true)) },
  { how: "the browser comes online", wake: comeOnline },
  { how: "a late retry timer fires before the minute timer", wake: (page) => page.clock.runFor(30 * second) },
];

for (const { how, wake } of wakes) {
  test(`after a sleep past midnight, when ${how}, only the new day's forecast is asked for`, async ({ page }) => {
    const requests = await open(page, "overnight", { openMeteo: [503, "open-meteo/2026-12-22.json"] }, "2026-12-21T23:59:20+02:00");

    // setSystemTime moves the clock without firing a timer, as a sleeping computer does.
    await page.clock.setSystemTime("2026-12-22T08:00:00+02:00");
    await wake(page);

    await expect(forecastLines(page)).toHaveText(from22December);
    expect(await requestCounts(page, requests)).toEqual({ ...allApis(1), forecast: 2 });
  });
}

test("a year that stays in the week across midnight keeps its own retry time when the next year joins", async ({ page }) => {
  const requests = await open(page, "christmas-week", { nager: { "2026": 503, "2027": "nager/2027.json" } }, "2026-12-25T23:59:50+02:00");
  const years = () => requests.holidays.map((request) => new URL(request.url()).pathname);

  await page.clock.fastForward("00:11");
  await expect(labels(page)).toHaveText(["New Year's Day"]);
  await requestCounts(page, requests);
  expect(years()).toEqual(["/api/v3/PublicHolidays/2026/BG", "/api/v3/PublicHolidays/2027/BG"]);

  await page.clock.runFor(19 * second);
  await requestCounts(page, requests);
  expect(years()).toEqual(["/api/v3/PublicHolidays/2026/BG", "/api/v3/PublicHolidays/2027/BG", "/api/v3/PublicHolidays/2026/BG"]);
});
