import { expect, test, type Page } from "@playwright/test";
import { emptyData } from "../../src/domain/data";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";
import { savedText, stored } from "../support/almanac";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const tab = (page: Page, view: "Plan" | "Habits") => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const cell = (page: Page, label: string) => page.getByRole("button", { name: `Run, ${label}`, exact: true });
const row = (page: Page) => page.getByRole("list", { name: "Habits" }).getByRole("listitem").first();
const cells = (page: Page) => row(page).locator("button.habit-cell");
const days = (page: Page) => row(page).locator("button.habit-day");
const pressed = (page: Page) => cells(page).evaluateAll((buttons) => buttons.map((button, index) => (button.getAttribute("aria-pressed") === "true" ? index : -1)).filter((index) => index >= 0));
const pressedDays = (page: Page) => days(page).evaluateAll((buttons) => buttons.filter((button) => button.getAttribute("aria-pressed") === "true").map((button) => button.getAttribute("title")));
const says = (page: Page, text: string) => expect(row(page).getByText(text, { exact: true })).toBeVisible();
const hydrated = (page: Page) => expect(page.getByRole("heading", { level: 1, name: "Week of 21 December" })).toBeVisible();
const storedHabits = async (page: Page) => (await stored(page)).habits.map(({ name, doneDays }) => ({ name, doneDays }));

test("add, tick, untick, reload, plan panel and delete", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  await hydrated(page);
  await tab(page, "Habits").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Habits");

  const input = page.getByRole("textbox", { name: "Add a habit" });
  await expect(input).toHaveAttribute("placeholder", "What do you want to do every day?");
  const before = await savedText(page);
  await input.fill("   ");
  await input.press("Enter");
  await expect(page.getByRole("list", { name: "Habits" })).toHaveCount(0);
  expect(before).toBe(JSON.stringify(emptyData));
  expect(await savedText(page)).toBe(before);

  await input.fill("Run");
  await input.press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.getByRole("list", { name: "Habits" }).getByRole("listitem")).toHaveCount(1);
  await expect(days(page)).toHaveCount(28);
  await says(page, "Not started yet");
  await expect(page.getByText("1 left for Monday 21 December.", { exact: true })).toBeVisible();

  await cell(page, "Sat 19 December").click();
  await says(page, "Last done 2 days ago");
  await cell(page, "Sun 20 December").click();
  await says(page, "Tick today to make it 3 days");
  await cell(page, "today").click();
  await expect(cell(page, "today")).toHaveAttribute("aria-pressed", "true");
  await says(page, "3 days in a row");
  await expect(page.getByText("All done for today.", { exact: true })).toBeVisible();
  await expect(row(page)).toHaveCSS("background-color", "rgb(249, 222, 155)");
  expect(await pressedDays(page)).toEqual(["Sat 19 December", "Sun 20 December"]);
  expect(await storedHabits(page)).toEqual([{ name: "Run", doneDays: ["2026-12-19", "2026-12-20", "2026-12-21"] }]);

  await cell(page, "Mon 23 November").click();
  await expect(cell(page, "Mon 23 November")).toHaveAttribute("aria-pressed", "true");
  expect((await storedHabits(page))[0].doneDays).toEqual(["2026-11-23", "2026-12-19", "2026-12-20", "2026-12-21"]);
  await cell(page, "Mon 23 November").click();
  await expect(cell(page, "Mon 23 November")).toHaveAttribute("aria-pressed", "false");

  await cell(page, "today").click();
  await expect(cell(page, "today")).toHaveAttribute("aria-pressed", "false");
  await says(page, "Tick today to make it 3 days");

  await page.reload();
  await hydrated(page);
  await tab(page, "Habits").click();
  await says(page, "Tick today to make it 3 days");
  expect(await pressedDays(page)).toEqual(["Sat 19 December", "Sun 20 December"]);

  await tab(page, "Plan").click();
  await expect(page.getByRole("heading", { level: 2, name: "Habits, last four weeks" })).toBeVisible();
  await expect(page.getByText("2 day streak")).toBeVisible();
  expect(await pressed(page)).toEqual([25, 26]);
  await expect(page.getByRole("button", { name: "Delete Run" })).toHaveCount(0);

  await cell(page, "Fri 18 December").click();
  await expect(cell(page, "Fri 18 December")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("3 day streak")).toBeVisible();
  expect((await storedHabits(page))[0].doneDays).toEqual(["2026-12-18", "2026-12-19", "2026-12-20"]);
  expect(await pressed(page)).toEqual([24, 25, 26]);
  await tab(page, "Habits").click();
  expect(await pressedDays(page)).toEqual(["Fri 18 December", "Sat 19 December", "Sun 20 December"]);
  await says(page, "Tick today to make it 4 days");

  await page.getByRole("button", { name: "Delete Run" }).click();
  await expect(page.getByRole("list", { name: "Habits" })).toHaveCount(0);
  await tab(page, "Plan").click();
  await expect(page.getByText("No habits yet. Add one in the Habits view.")).toBeVisible();
  expect(await storedHabits(page)).toEqual([]);
});

test("the Add button adds a habit", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  await hydrated(page);
  await tab(page, "Habits").click();
  await page.getByRole("textbox", { name: "Add a habit" }).fill("  Read  ");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("button", { name: "Delete Read" })).toBeVisible();
  expect(await storedHabits(page)).toEqual([{ name: "Read", doneDays: [] }]);
});
