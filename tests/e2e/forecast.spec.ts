import { expect, test, type Page } from "@playwright/test";
import { contrast } from "../support/contrast.mjs";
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
const header = (page: Page) => page.getByRole("banner");

const weekLines = ["Cloudy, -1° to 6°", "Snow, -4° to 1°", "Snow, -6° to 0°", "Clear, -4° to 4°", "Clear, -2° to 7°", "Cloudy, 0° to 5°", "Rain, 3° to 7°"];
const fills = {
  clear: "rgb(249, 222, 155)",
  cloudy: "rgb(213, 222, 233)",
  rain: "rgb(98, 115, 138)",
  snow: "rgb(237, 243, 250)",
};
const weekConditions = ["cloudy", "snow", "snow", "clear", "clear", "cloudy", "rain"] as const;

function openMeteoRequests(page: Page) {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "api.open-meteo.com") urls.push(request.url());
  });
  return urls;
}

test("christmas-week shows each day's condition, temperatures and fill, and the current weather in the header", async ({ page }) => {
  const requests = openMeteoRequests(page);
  await stubApis(page, "christmas-week");
  await page.goto("/");

  await expect(forecastLines(page)).toHaveText(weekLines);
  await expect(header(page).getByText(/^Sofia/)).toHaveText("Sofia, 1° and cloudy");

  const painted = await columns(page).evaluateAll((items) =>
    items.map((item) => {
      const style = getComputedStyle(item);
      return {
        condition: item.getAttribute("data-condition"),
        backgroundColor: style.backgroundColor,
        backgroundImage: style.backgroundImage,
        color: style.color,
        weekdayColor: getComputedStyle(item.querySelector(".weekday")!).color,
        iconHidden: item.querySelector("svg")?.getAttribute("aria-hidden"),
      };
    }),
  );
  expect(painted.map((column) => column.condition)).toEqual([...weekConditions]);
  expect(painted.map((column) => column.backgroundColor)).toEqual(weekConditions.map((condition) => fills[condition]));
  expect(painted.map((column) => column.iconHidden)).toEqual(Array(7).fill("true"));
  for (const column of painted) {
    if (column.condition === "snow") expect(column.backgroundImage).toContain("radial-gradient");
    else expect(column.backgroundImage).toBe("none");
    const white = column.condition === "rain";
    expect(column.color === "rgb(255, 255, 255)", `${column.condition} text color ${column.color}`).toBe(white);
    expect(column.weekdayColor === "rgb(255, 255, 255)", `${column.condition} weekday color ${column.weekdayColor}`).toBe(white);
  }
  const today = await columns(page).first().evaluate((item) => getComputedStyle(item).boxShadow);
  expect(today).toContain("inset");

  await expect(page.getByRole("status")).toHaveCount(0);
  await header(page).getByRole("button", { name: "Habits" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Habits");
  await expect(header(page).getByText(/^Sofia/)).toHaveText("Sofia, 1° and cloudy");
  await header(page).getByRole("button", { name: "Plan" }).click();
  await expect(forecastLines(page)).toHaveText(weekLines);
  expect(requests).toHaveLength(1);
});

test("the date, the weekday and the forecast line on the rain fill have a contrast of at least 4.5:1", async ({ page }) => {
  await stubApis(page, "christmas-week");
  await page.goto("/");

  await expect(forecastLines(page)).toHaveCount(7);
  const rain = await page.locator('.day[data-condition="rain"]').evaluate((column) => {
    const colorOf = (selector: string) => getComputedStyle(column.querySelector(selector)!).color;
    return {
      fill: getComputedStyle(column).backgroundColor,
      text: { date: colorOf(".date"), weekday: colorOf(".weekday"), forecast: colorOf(".forecast span") },
    };
  });
  expect(rain).toEqual({ fill: "rgb(98, 115, 138)", text: { date: "rgb(255, 255, 255)", weekday: "rgb(255, 255, 255)", forecast: "rgb(255, 255, 255)" } });
  for (const [name, color] of Object.entries(rain.text)) {
    const ratio = contrast(color, rain.fill);
    console.log(`rain ${name}: ${color} on ${rain.fill} is ${ratio.toFixed(2)}:1`);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
});

test("new-year-week maps the forecast to columns by date", async ({ page }) => {
  await stubApis(page, "new-year-week");
  await page.goto("/");

  await expect(header(page).getByText(/^Sofia/)).toHaveText("Sofia, 0° and cloudy");
  await expect(forecastLines(page)).toHaveCount(7);
  await expect(columns(page).first()).toHaveAttribute("data-condition", "rain");
  await expect(columns(page).first().getByText("Today", { exact: true })).toHaveCSS("color", "rgb(27, 34, 53)");
  await expect(columns(page).last()).toHaveAttribute("data-condition", "cloudy");
});

test("a forecast that misses the week's days leaves those columns blank, matched by date", async ({ page }) => {
  await stubApis(page, "christmas-week", { openMeteo: "open-meteo/2026-12-26.json" });
  await page.goto("/");

  await expect(columns(page)).toHaveCount(7);
  await expect(header(page).getByText(/^Sofia/)).toHaveText("Sofia, 0° and cloudy");
  await expect(forecastLines(page)).toHaveText(["Rain, -1° to 3°", "Cloudy, 0° to 4°"]);
  await expect(columns(page).nth(5)).toHaveAttribute("data-condition", "rain");
  await expect(columns(page).nth(6)).toHaveAttribute("data-condition", "cloudy");
  for (const i of [0, 1, 2, 3, 4]) await expect(columns(page).nth(i)).not.toHaveAttribute("data-condition");
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("an unknown current code leaves the condition out of the header and keeps the 7 forecasts", async ({ page }) => {
  await stubApis(page, "christmas-week", { openMeteo: "open-meteo/unknown-now.json" });
  await page.goto("/");

  await expect(header(page).getByText(/^Sofia/)).toHaveText("Sofia, 5°");
  await expect(forecastLines(page)).toHaveText(weekLines);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("a failed forecast leaves the 7 columns, one Forecast unavailable line and a bare header", async ({ page }) => {
  await stubApis(page, "christmas-week", { openMeteo: "fail" });
  await page.goto("/");

  await expect(page.getByRole("status")).toHaveText("Forecast unavailable");
  await expect(page.getByRole("status")).toHaveCount(1);
  await expect(columns(page)).toHaveCount(7);
  await expect(forecastLines(page)).toHaveCount(0);
  await expect(page.locator("[data-condition]")).toHaveCount(0);
  await expect(header(page).getByText(/^Sofia/)).toHaveText(/^Sofia$/);
  await expect(page.getByText("Forecast unavailable")).toHaveCount(1);
});

test("a forecast that never answers shows the columns, then Forecast unavailable after 8 seconds", async ({ page }) => {
  await stubApis(page, "christmas-week", { openMeteo: "hang" });
  await page.goto("/");

  await expect(columns(page)).toHaveCount(7);
  await expect(header(page).getByText(/^Sofia/)).toHaveText(/^Sofia$/);
  await expect(page.getByText("Forecast unavailable")).toHaveCount(0);

  await page.clock.fastForward("00:09");

  await expect(page.getByText("Forecast unavailable")).toHaveCount(1);
  await expect(page.getByRole("status")).toHaveText("Forecast unavailable");
  await expect(columns(page)).toHaveCount(7);
  await expect(forecastLines(page)).toHaveCount(0);
  await expect(header(page).getByText(/^Sofia/)).toHaveText(/^Sofia$/);
});
