import { expect, test, type Page } from "@playwright/test";
import { tabKey } from "../support/keyboard.mjs";
import { consoleErrors, stubApis, type Answers } from "../support/stub-apis.mjs";

type Preset = {
  name?: string;
  saved: string | undefined;
  tasks: number;
  carried?: number;
  habits: number;
  tickedCells: number;
  longName?: string;
  timer?: "running" | "paused";
  forecast?: { answers: Answers; pastMidnight: boolean; header: string; columns: number; status: string[] };
  tick?: { title: string; nager: Answers; labels: number; summary: string; totals: string[] };
};
const presets: Preset[] = [
  { saved: undefined, tasks: 0, habits: 0, tickedCells: 0 },
  { saved: "long-titles", tasks: 6, habits: 0, tickedCells: 0 },
  { saved: "focus-running", tasks: 2, habits: 0, tickedCells: 0, timer: "running" },
  { saved: "focus-paused", tasks: 1, carried: 0, habits: 0, tickedCells: 0, timer: "paused" },
  {
    saved: "ticked-timer",
    tasks: 4,
    carried: 0,
    habits: 0,
    tickedCells: 0,
    tick: {
      title: "Finish the quarterly report for the neighbourhood association and email it to every board member",
      nager: "nager/duplicate-2026.json",
      labels: 4,
      summary: "1 session today, 10 min",
      totals: ["10 min", "10 min"],
    },
  },
  { saved: "long-habits", tasks: 0, habits: 10, tickedCells: 26, longName: "Supercalifragilisticexpialidocious_Pneumonoultramicroscopic_habit" },
  {
    name: "long-titles with an unknown current code",
    saved: "long-titles",
    tasks: 6,
    habits: 0,
    tickedCells: 0,
    forecast: { answers: "open-meteo/unknown-now.json", pastMidnight: false, header: "Sofia, 5°", columns: 7, status: [] },
  },
  {
    name: "long-titles after midnight with a failed forecast",
    saved: "long-titles",
    tasks: 5,
    carried: 2,
    habits: 0,
    tickedCells: 0,
    forecast: { answers: ["open-meteo/2026-12-21.json", 503], pastMidnight: true, header: "Sofia", columns: 6, status: ["Forecast unavailable"] },
  },
];

let errors: string[];
let expected: Preset;
test.afterEach(() => {
  expect(errors).toEqual([]);
});

async function setup(page: Page, preset: Preset) {
  errors = consoleErrors(page);
  expected = preset;
  const { answers, pastMidnight } = preset.forecast ?? {};
  const overrides = { ...(answers && { openMeteo: answers }), ...(preset.tick && { nager: preset.tick.nager }) };
  await stubApis(page, pastMidnight ? "overnight" : "christmas-week", overrides, { saved: preset.saved });
}

async function crossMidnight(page: Page) {
  await expect(page.locator(".forecast")).toHaveCount(7);
  await expect(page.locator(".holiday")).toHaveCount(3);
  await expect(page.locator(".habits-quote")).toHaveCount(1);
  await page.clock.fastForward("02:00");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Week of 22 December");
}

async function checkForecast(page: Page, view: string) {
  if (!expected.forecast || view !== "Plan") return;
  await expect(page.getByRole("banner").getByText(/^Sofia/)).toHaveText(expected.forecast.header);
  await expect(page.getByRole("status")).toHaveText(expected.forecast.status);
  await expect(page.locator(".forecast")).toHaveCount(expected.forecast.columns);
}

async function checkHabits(page: Page, view: string) {
  if (expected.habits === 0 || (view !== "Plan" && view !== "Habits")) return;
  const habits = page.getByRole("list", { name: "Habits" });
  await expect(habits.getByRole("listitem")).toHaveCount(expected.habits);
  await expect(habits.locator('button[aria-pressed="true"]')).toHaveCount(expected.tickedCells);
  await expect(habits.getByText(expected.longName!)).toBeVisible();
}

async function checkFocus(page: Page, view: string) {
  if (!expected.timer || (view !== "Plan" && view !== "Focus")) return;
  await expect(page.getByRole("button", { name: expected.timer === "running" ? "Pause" : "Start", exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Finish task" })).toBeEnabled();
  if (view === "Focus") await expect(page.getByRole("button", { name: "Reset" })).toBeEnabled();
  await expect(page.getByRole("timer")).toHaveText(/^\d\d:\d\d$/);
  if (view === "Focus") return expect(page.locator(".focus-totals dd")).toHaveText(["25 min", "25 min"]);
  await expect(page.getByText("1 session today, 25 min", { exact: true })).toBeVisible();
}

async function checkTick(page: Page, view: string) {
  if (!expected.tick || (view !== "Plan" && view !== "Focus")) return;
  if (view === "Focus") {
    await expect(page.locator(".focus-totals dd")).toHaveText(expected.tick.totals);
    return expect(page.getByRole("combobox", { name: "Task" })).toHaveValue("");
  }
  await expect(page.getByText(expected.tick.summary, { exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: expected.tick.title })).toBeChecked();
  await expect(page.getByRole("button", { name: "Choose a task" })).toBeVisible();
  await expect(page.locator(".holiday")).toHaveCount(expected.tick.labels);
}

async function forEachView(page: Page, check: () => Promise<void>) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  if (expected.forecast?.pastMidnight) await crossMidnight(page);
  await expect(page.getByRole("checkbox")).toHaveCount(expected.tasks);
  if (expected.tasks > 0) await expect(page.getByText("Carried over")).toHaveCount(expected.carried ?? 1);
  if (expected.tick) await page.getByRole("checkbox", { name: expected.tick.title }).check();
  const nav = page.getByRole("navigation", { name: "Views" });
  const views = await nav.getByRole("button").allInnerTexts();
  expect(views.length).toBeGreaterThan(0);
  for (const view of views) {
    await nav.getByRole("button", { name: view, exact: true }).click();
    await expect(nav.getByRole("button", { pressed: true })).toHaveText([view]);
    await checkHabits(page, view);
    await checkFocus(page, view);
    await checkForecast(page, view);
    await checkTick(page, view);
    await check();
  }
}

type Stop = {
  label: string;
  again: boolean;
  outlineStyle: string;
  outlineWidth: number;
} | null;

for (const preset of presets) {
  const name = preset.name ?? preset.saved ?? "no saved data";
  test(`${name}: at 390 px wide nothing is cut off and every control scrolls into view`, async ({ page }) => {
    await setup(page, preset);
    await page.setViewportSize({
      width: 390,
      height: page.viewportSize()!.height,
    });
    await forEachView(page, async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      const problems = await page.evaluate(() =>
        [...document.querySelectorAll("button, input, select")].flatMap((control) => {
          control.scrollIntoView({ block: "nearest", inline: "nearest" });
          const box = control.getBoundingClientRect();
          const label = control.outerHTML.slice(0, 80);
          if (box.width * box.height <= 0) return [`${label} has no area`];
          if (box.x < 0 || box.x + box.width > 390) return [`${label} spans ${box.x} to ${box.x + box.width}`];
          return [];
        }),
      );
      expect(problems).toEqual([]);
    });
  });

  test(`${name}: Tab reaches every interactive element and each shows a focus ring of at least 2 px`, async ({ page }) => {
    await setup(page, preset);
    await forEachView(page, async () => {
      await page.evaluate(() => Object.assign(window, { tabStops: new Set<Element>() }));
      await page.mouse.click(1, 1);
      const stops: NonNullable<Stop>[] = [];
      for (let presses = 0; presses < 500; presses++) {
        await page.keyboard.press(tabKey(page));
        const stop: Stop = await page.evaluate(() => {
          const seen = (window as unknown as { tabStops: Set<Element> }).tabStops;
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          const again = seen.has(element);
          seen.add(element);
          const style = getComputedStyle(element);
          return {
            label: element.outerHTML.slice(0, 80),
            again,
            outlineStyle: style.outlineStyle,
            outlineWidth: parseFloat(style.outlineWidth),
          };
        });
        if (stop?.again) break;
        if (stop) stops.push(stop);
      }
      expect(stops.length).toBeGreaterThan(0);
      expect(stops.filter((stop) => stop.outlineStyle === "none" || stop.outlineWidth < 2)).toEqual([]);

      const missed = await page.evaluate(() => {
        const seen = (window as unknown as { tabStops: Set<Element> }).tabStops;
        return [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])")]
          .filter((element) => element.checkVisibility() && !(element as HTMLButtonElement).disabled && !seen.has(element))
          .map((element) => element.outerHTML.slice(0, 80));
      });
      expect(missed).toEqual([]);
    });
  });

  test(`${name}: with reduced motion nothing transitions or animates after an interaction`, async ({ page }) => {
    await setup(page, preset);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await forEachView(page, async () => {
      const moving = await page.evaluate(() =>
        [...document.querySelectorAll("*")].flatMap((element) =>
          [null, "::before", "::after"].flatMap((pseudo) => {
            const style = getComputedStyle(element, pseudo);
            const durations = `${style.transitionDuration}, ${style.animationDuration}`.split(",").map((value) => value.trim());
            return durations.every((value) => value === "0s") ? [] : [`${element.tagName.toLowerCase()}${pseudo ?? ""} ${style.transitionDuration} / ${style.animationDuration}`];
          }),
        ),
      );
      expect(moving).toEqual([]);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
  });
}

test("at 1280 px the page uses design A's background, fonts and Today outline", async ({ page }) => {
  await setup(page, presets[0]);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const tokens = await page.evaluate(() => {
    const unquote = (family: string) => family.trim().replace(/^["']|["']$/g, "");
    const firstFamily = (element: Element) => unquote(getComputedStyle(element).fontFamily.split(",")[0]);
    const h1 = firstFamily(document.querySelector("h1")!);
    const body = firstFamily(document.body);
    return {
      background: getComputedStyle(document.body).backgroundColor,
      h1,
      body,
      checks: {
        h1: document.fonts.check(`800 40px "${h1}"`),
        body: document.fonts.check(`15px "${body}"`),
      },
      faces: [...document.fonts].map((face) => ({
        family: unquote(face.family),
        status: face.status,
      })),
      today: getComputedStyle(document.querySelector('[aria-current="date"]')!).boxShadow,
    };
  });
  console.log(`fonts: h1 "${tokens.h1}", body "${tokens.body}", faces ${JSON.stringify(tokens.faces)}`);

  expect(tokens.background).toBe("rgb(230, 236, 243)");
  expect(tokens.h1).toMatch(/^[\W_]*Bricolage[\W_]+Grotesque(?![\W_]*Fallback)/);
  expect(tokens.body).toMatch(/^[\W_]*Instrument[\W_]+Sans(?![\W_]*Fallback)/);
  expect(tokens.checks).toEqual({ h1: true, body: true });
  expect(tokens.faces).toContainEqual({ family: tokens.h1, status: "loaded" });
  expect(tokens.faces).toContainEqual({
    family: tokens.body,
    status: "loaded",
  });
  expect(tokens.today).toBe("rgb(27, 34, 53) 0px 0px 0px 2px inset");
});
