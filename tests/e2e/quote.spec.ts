import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { addField, tasksIn } from "../support/almanac";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const { quotes }: { quotes: { quote: string; author: string }[] } = JSON.parse(readFileSync(new URL("../../fixtures/dummyjson/quotes.json", import.meta.url), "utf8"));
const lineOf = ({ quote, author }: { quote: string; author: string }) => `“${quote}” ${author}`;
const on21December = lineOf(quotes[3]);
const on22December = lineOf(quotes[4]);
const quotesUrl = "https://dummyjson.com/quotes?limit=0";

const line = (page: Page) => page.locator(".habits-quote");
const columns = (page: Page) => page.getByRole("list", { name: "This week" }).getByRole("listitem").filter({ has: page.getByRole("heading") });
const labels = (page: Page) => page.locator(".holiday");
const panelHeading = (page: Page) => page.getByRole("heading", { level: 2, name: "Habits, last four weeks" });
const tab = (page: Page, view: "Plan" | "Habits" | "Focus") => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

function quoteRequests(page: Page) {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "dummyjson.com") urls.push(request.url());
  });
  return urls;
}

test("christmas-week shows the quote of 21 December, from one request per load", async ({ page }) => {
  const requests = quoteRequests(page);
  await stubApis(page, "christmas-week");
  await page.goto("/");

  await expect(line(page)).toHaveText(on21December);
  expect(requests).toEqual([quotesUrl]);

  await tab(page, "Habits").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Habits");
  await expect(line(page)).toHaveCount(0);
  await expect(page.getByText(quotes[3].quote)).toHaveCount(0);
  await tab(page, "Plan").click();
  await expect(line(page)).toHaveText(on21December);
  expect(requests).toEqual([quotesUrl]);

  await page.reload();
  await expect(line(page)).toHaveText(on21December);
  expect(requests).toEqual([quotesUrl, quotesUrl]);
});

test("the quote line is set in Instrument Sans", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  await expect(line(page)).toHaveText(on21December);

  const firstFamily = await line(page).evaluate((element) => getComputedStyle(element).fontFamily.split(",")[0]);
  expect(firstFamily).toMatch(/^[\W_]*Instrument[\W_]+Sans(?![\W_]*Fallback)/);
});

test("at Sofia midnight the next quote shows with no new request, and the longest one fits at 390 px", async ({ page }) => {
  const requests = quoteRequests(page);
  await stubApis(page, "before-midnight");
  await page.setViewportSize({ width: 390, height: page.viewportSize()!.height });
  await page.goto("/");
  await expect(line(page)).toHaveText(on21December);

  await page.clock.fastForward("01:00");

  await expect(line(page)).toHaveText(on22December);
  expect(requests).toEqual([quotesUrl]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const box = (await line(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
});

test("failed quotes show no quote line and leave the habits panel", async ({ page }) => {
  await stubApis(page, "christmas-week", { dummyjson: "fail" });
  const answered = page.waitForResponse(quotesUrl);
  await page.goto("/");
  expect((await answered).status()).toBe(500);

  await expect(labels(page)).toHaveCount(3);
  await expect(panelHeading(page)).toBeVisible();
  await expect(line(page)).toHaveCount(0);
});

test("quotes that never answer show no quote line, then still none after 9 seconds", async ({ page }) => {
  const requests = quoteRequests(page);
  await stubApis(page, "christmas-week", { dummyjson: "hang" });
  await page.goto("/");

  await expect(labels(page)).toHaveCount(3);
  await expect(panelHeading(page)).toBeVisible();
  await expect(line(page)).toHaveCount(0);
  expect(requests).toEqual([quotesUrl]);

  await page.clock.fastForward("00:09");

  await expect(columns(page)).toHaveCount(7);
  await expect(panelHeading(page)).toBeVisible();
  await expect(line(page)).toHaveCount(0);
  expect(requests).toEqual([quotesUrl]);
});

async function planWithoutApis(page: Page) {
  await tab(page, "Plan").click();
  await expect(columns(page)).toHaveCount(7);
  await expect(labels(page)).toHaveCount(0);
  await expect(line(page)).toHaveCount(0);
  await expect(panelHeading(page)).toBeVisible();
}

async function tasksHabitsAndTimerWork(page: Page, round: string) {
  const errand = `Errand ${round}`;
  const letters = `Letters ${round}`;
  const habit = `Walk ${round}`;
  await planWithoutApis(page);
  for (const title of [errand, letters]) {
    await addField(page, "Mon").fill(title);
    await addField(page, "Mon").press("Enter");
  }
  await tasksIn(page, "Mon").getByRole("checkbox", { name: errand }).check();
  await expect(tasksIn(page, "Mon").getByRole("checkbox", { name: errand })).toBeChecked();
  await tasksIn(page, "Mon").filter({ hasText: letters }).getByRole("combobox", { name: "Move to day" }).selectOption({ label: "Thu 24" });
  await expect(tasksIn(page, "Thu").filter({ hasText: letters })).toHaveCount(1);
  await expect(tasksIn(page, "Mon").filter({ hasText: letters })).toHaveCount(0);

  await tab(page, "Habits").click();
  await page.getByRole("textbox", { name: "Add a habit" }).fill(habit);
  await page.getByRole("textbox", { name: "Add a habit" }).press("Enter");
  const today = button(page, `${habit}, today`);
  await today.click();
  await expect(today).toHaveAttribute("aria-pressed", "true");
  await planWithoutApis(page);
  await expect(button(page, `${habit}, Mon 21 December`)).toHaveAttribute("aria-pressed", "true");

  await tab(page, "Focus").click();
  await page.getByRole("combobox", { name: "Task" }).selectOption({ label: letters });
  await button(page, "Start").click();
  await page.clock.fastForward("00:02");
  await expect(page.getByRole("timer")).toHaveText("24:58");
  await button(page, "Pause").click();
  await page.clock.fastForward("00:02");
  await expect(button(page, "Start")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("24:58");
  await button(page, "Reset").click();
  await expect(page.getByRole("timer")).toHaveText("25:00");
  await planWithoutApis(page);
}

async function openWithAllApis(page: Page, response: "fail" | "hang") {
  await stubApis(page, "christmas-week", { openMeteo: response, nager: response, dummyjson: response });
  await page.goto("/");
  await expect(columns(page)).toHaveCount(7);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

const forecastUnavailable = (page: Page) => page.getByRole("status").filter({ hasText: "Forecast unavailable" });

test("with all three APIs failing, tasks, habits and the timer work", async ({ page }) => {
  await openWithAllApis(page, "fail");
  await expect(forecastUnavailable(page)).toBeVisible();
  await tasksHabitsAndTimerWork(page, "after the failures");
  await expect(forecastUnavailable(page)).toBeVisible();
});

test("with all three APIs hanging, tasks, habits and the timer work before and after the 8 second timeout", async ({ page }) => {
  await openWithAllApis(page, "hang");
  await tasksHabitsAndTimerWork(page, "before the timeout");
  await expect(forecastUnavailable(page)).toHaveCount(0);

  await page.clock.fastForward("00:09");

  await expect(forecastUnavailable(page)).toBeVisible();
  await tasksHabitsAndTimerWork(page, "after the timeout");
});
