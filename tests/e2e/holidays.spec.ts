import { expect, test, type Page } from "@playwright/test";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const columns = (page: Page) => page.getByRole("list", { name: "This week" }).getByRole("listitem");
const forecastLines = (page: Page) => columns(page).getByRole("paragraph");
const labels = (page: Page) => page.locator(".holiday");
const header = (page: Page) => page.getByRole("banner");

const weekLines = ["Cloudy, -1° to 6°", "Snow, -4° to 1°", "Snow, -6° to 0°", "Clear, -4° to 4°", "Clear, -2° to 7°", "Cloudy, 0° to 5°", "Rain, 3° to 7°"];
const newYearLines = ["Rain, -1° to 3°", "Cloudy, 0° to 4°", "Cloudy, -1° to 3°", "Snow, -2° to 1°", "Clear, -4° to 0°", "Rain, -1° to 2°", "Cloudy, 0° to 3°"];
const bothYears = ["https://date.nager.at/api/v3/PublicHolidays/2026/BG", "https://date.nager.at/api/v3/PublicHolidays/2027/BG"];

function columnLabels(page: Page) {
  return columns(page).evaluateAll((items) => items.map((item) => [...item.querySelectorAll(".holiday")].map((label) => label.textContent)));
}

function nagerRequests(page: Page) {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "date.nager.at") urls.push(request.url());
  });
  return urls;
}

test("christmas-week labels Christmas Eve, Christmas Day and Second day of Christmas on Thu, Fri and Sat", async ({ page }) => {
  const requests = nagerRequests(page);
  await stubApis(page, "christmas-week");
  await page.goto("/");

  await expect(labels(page)).toHaveCount(3);
  expect(await columnLabels(page)).toEqual([[], [], [], ["Christmas Eve"], ["Christmas Day"], ["Second day of Christmas"], []]);
  expect(requests).toEqual(["https://date.nager.at/api/v3/PublicHolidays/2026/BG"]);

  await header(page).getByRole("button", { name: "Habits" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Habits");
  await header(page).getByRole("button", { name: "Plan" }).click();
  await expect(labels(page)).toHaveCount(3);
  expect(await columnLabels(page)).toEqual([[], [], [], ["Christmas Eve"], ["Christmas Day"], ["Second day of Christmas"], []]);
  expect(requests).toHaveLength(1);
  await expect(forecastLines(page)).toHaveText(weekLines);
  await expect(columns(page)).toHaveCount(7);
});

test("new-year-week labels 26 December and 1 January from two requests, one per year", async ({ page }) => {
  const requests = nagerRequests(page);
  await stubApis(page, "new-year-week");
  await page.goto("/");

  await expect(labels(page)).toHaveCount(2);
  expect(await columnLabels(page)).toEqual([["Second day of Christmas"], [], [], [], [], [], ["New Year's Day"]]);
  expect([...requests].sort()).toEqual(bothYears);
});

test("a failed Nager.Date shows no label and leaves the forecast, columns and header alone", async ({ page }) => {
  const requests = nagerRequests(page);
  await stubApis(page, "new-year-week", { nager: "fail" });
  const answers = Promise.all(bothYears.map((url) => page.waitForResponse(url)));
  await page.goto("/");
  expect((await answers).map((answer) => answer.status())).toEqual([500, 500]);
  expect([...requests].sort()).toEqual(bothYears);

  await expect(columns(page)).toHaveCount(7);
  await expect(forecastLines(page)).toHaveText(newYearLines);
  await expect(header(page).getByText(/^Sofia/)).toHaveText("Sofia, 0° and cloudy");
  await expect(labels(page)).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("a Nager.Date that never answers shows no label, then still none after 9 seconds", async ({ page }) => {
  await stubApis(page, "christmas-week", { nager: "hang" });
  await page.goto("/");

  await expect(forecastLines(page)).toHaveText(weekLines);
  await expect(labels(page)).toHaveCount(0);

  await page.clock.fastForward("00:09");

  await expect(labels(page)).toHaveCount(0);
  await expect(forecastLines(page)).toHaveText(weekLines);
  await expect(page.getByText("Forecast unavailable")).toHaveCount(0);
  await expect(columns(page)).toHaveCount(7);
});

test("a year that fails leaves only its own days unlabelled", async ({ page }) => {
  await stubApis(page, "new-year-week", { nager: { "2026": "nager/2026.json", "2027": "fail" } });
  await page.goto("/");

  await expect(labels(page)).toHaveCount(1);
  expect(await columnLabels(page)).toEqual([["Second day of Christmas"], [], [], [], [], [], []]);
  await expect(forecastLines(page)).toHaveCount(7);
});

test("two holidays with one name on a day show one label", async ({ page }) => {
  await stubApis(page, "christmas-week", { nager: "nager/duplicate-2026.json" });
  await page.goto("/");

  await expect(labels(page).first()).toBeVisible();
  const long = "Day of the Bulgarian Enlighteners, Teachers, Librarians and Community Centre Volunteers";
  expect(await columnLabels(page)).toEqual([[], [], [], ["Christmas Eve"], ["Christmas Day"], ["Second day of Christmas"], [long]]);
});
