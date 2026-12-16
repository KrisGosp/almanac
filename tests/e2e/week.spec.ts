import { expect, test, type Page } from "@playwright/test";
import { tabKey } from "../support/keyboard.mjs";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = consoleErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

const columnHeadings = (page: Page) => page.getByRole("list", { name: "This week" }).getByRole("heading");

test("christmas-week shows today and the next 6 days, with only today outlined", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");

  const names = ["Today Mon 21", "Tue 22", "Wed 23", "Thu 24", "Fri 25", "Sat 26", "Sun 27"];
  await expect(columnHeadings(page)).toHaveText(names);
  for (const [i, name] of names.entries()) await expect(columnHeadings(page).nth(i)).toHaveAccessibleName(name);

  const columns = await page
    .getByRole("list", { name: "This week" })
    .getByRole("listitem")
    .evaluateAll((items) => items.map((item) => ({ current: item.getAttribute("aria-current"), shadow: getComputedStyle(item).boxShadow })));
  expect(columns).toHaveLength(7);
  expect(columns[0].current).toBe("date");
  expect(columns[0].shadow).toContain("inset");
  expect(columns.slice(1)).toEqual(Array(6).fill({ current: null, shadow: "none" }));

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Week of 21 December");
  await expect(page.getByText("Monday 21 December.", { exact: true })).toBeVisible();
});

test("before-midnight rolls the columns over at Sofia midnight without a reload", async ({ page }) => {
  await stubApis(page, "before-midnight");
  await page.goto("/");
  await expect(columnHeadings(page).first()).toHaveText("Today Mon 21");
  await page.evaluate(() => Object.assign(window, { loadedBeforeMidnight: true }));

  await page.clock.fastForward("01:00");

  await expect(columnHeadings(page)).toHaveText(["Today Tue 22", "Wed 23", "Thu 24", "Fri 25", "Sat 26", "Sun 27", "Mon 28"]);
  expect(await page.evaluate(() => "loadedBeforeMidnight" in window)).toBe(true);
});

const views = [
  ["Habits", "Habits"],
  ["Focus", "Focus"],
  ["Plan", "Week of 21 December"],
] as const;

async function expectView(page: Page, button: string, h1: string) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
  await expect(page.getByRole("navigation", { name: "Views" }).getByRole("button", { pressed: true })).toHaveText([button]);
}

async function tabTo(page: Page, key: string, name: string) {
  const target = page.getByRole("navigation", { name: "Views" }).getByRole("button", { name });
  for (let presses = 0; presses < 20; presses++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(key);
  }
  throw new Error(`${key} never reached the ${name} button`);
}

test("the view buttons switch views by mouse and by keyboard", async ({ page, browserName }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");
  await expectView(page, "Plan", "Week of 21 December");

  for (const [button, h1] of views) {
    await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: button }).click();
    await expectView(page, button, h1);
  }
  for (const [button, h1] of views) {
    await tabTo(page, tabKey(browserName), button);
    await page.keyboard.press("Enter");
    await expectView(page, button, h1);
  }
});
