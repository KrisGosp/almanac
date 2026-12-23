import { contrast } from "../../../../../tests/support/contrast.mjs";

const lines = ["Cloudy, -1° to 6°", "Snow, -4° to 1°", "Snow, -6° to 0°", "Clear, -4° to 4°", "Clear, -2° to 7°", "Cloudy, 0° to 5°", "Rain, 3° to 7°"];
const conditions = ["cloudy", "snow", "snow", "clear", "clear", "cloudy", "rain"];
const fills = { clear: "rgb(249, 222, 155)", cloudy: "rgb(213, 222, 233)", rain: "rgb(98, 115, 138)", snow: "rgb(237, 243, 250)" };
const forecastLine = /^(Clear|Cloudy|Rain|Snow), -?\d+° to -?\d+°$/;
const headerWeather = /^Sofia, -?\d+° and (clear|cloudy|rain|snow)$/;

const week = (page) => page.getByRole("list", { name: "This week" });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function openWeek(ctx, scenario, overrides) {
  const page = await ctx.open(scenario ? { scenario, overrides } : {});
  const how = scenario ? `with scenario ${scenario}${overrides ? ` ${JSON.stringify(overrides)}` : ""}` : "with the real clock and APIs";
  ctx.log(`- action: open ${ctx.url}/ ${how}`);
  await page.goto(ctx.url + "/");
  await week(page).getByRole("listitem").nth(6).waitFor();
  return page;
}

async function observe(page) {
  const columns = await week(page)
    .getByRole("listitem")
    .evaluateAll((items) =>
      items.map((item) => {
        const style = getComputedStyle(item);
        return {
          condition: item.getAttribute("data-condition"),
          line: item.querySelector("p")?.textContent ?? null,
          background: style.backgroundColor,
          image: style.backgroundImage,
          color: style.color,
          icon: item.querySelector("svg")?.getAttribute("aria-hidden") ?? null,
        };
      }),
    );
  return {
    header: await page.getByRole("banner").getByText(/^Sofia/).first().innerText(),
    status: await page.getByRole("status").allInnerTexts(),
    columns: columns.length,
    lines: columns.map((column) => column.line),
    conditions: columns.map((column) => column.condition),
    backgrounds: columns.map((column) => column.background),
    snowImages: columns.filter((column) => column.condition === "snow").map((column) => column.image.startsWith("radial-gradient")),
    whiteText: columns.flatMap((column, i) => (column.color === "rgb(255, 255, 255)" ? [i] : [])),
    iconsHidden: columns.filter((column) => column.icon === "true").length,
  };
}

function observeRain(page) {
  return page.locator('.day[data-condition="rain"]').evaluateAll((columns) =>
    columns.map((column) => {
      const colorOf = (selector) => getComputedStyle(column.querySelector(selector)).color;
      return { fill: getComputedStyle(column).backgroundColor, date: colorOf(".date"), weekday: colorOf(".weekday"), forecast: colorOf(".forecast span") };
    }),
  );
}

async function driveLocal(ctx) {
  const { log } = ctx;
  const checks = [];

  const christmas = await openWeek(ctx, "christmas-week");
  await week(christmas).getByRole("listitem").nth(6).getByRole("paragraph").waitFor();
  const ok = await observe(christmas);
  log(`- observed: ${JSON.stringify(ok)}`);
  await ctx.capture();
  checks.push(
    [`christmas-week header reads Sofia, 1° and cloudy`, ok.header === "Sofia, 1° and cloudy"],
    [`christmas-week columns read ${lines.join(" | ")}`, same(ok.lines, lines)],
    ["christmas-week conditions are cloudy, snow, snow, clear, clear, cloudy, rain", same(ok.conditions, conditions)],
    ["christmas-week each fill matches its condition", same(ok.backgrounds, conditions.map((condition) => fills[condition]))],
    ["christmas-week snow columns have a radial-gradient dot background", same(ok.snowImages, [true, true])],
    ["christmas-week only the rain column has white text", same(ok.whiteText, [6])],
    ["christmas-week 7 icons are aria-hidden and no Forecast unavailable shows", ok.iconsHidden === 7 && ok.status.length === 0],
  );

  const [{ fill, ...text }] = await observeRain(christmas);
  const ratios = Object.fromEntries(Object.entries(text).map(([name, color]) => [name, Number(contrast(color, fill).toFixed(2))]));
  log(`- observed: ${JSON.stringify({ rain: { fill, text, ratios } })}`);
  checks.push(["christmas-week rain column: date, weekday and forecast line are white on the fill, at 4.5:1 or more", Object.values(text).every((color) => color === "rgb(255, 255, 255)" && contrast(color, fill) >= 4.5)]);

  const unknown = await openWeek(ctx, "christmas-week", { openMeteo: "open-meteo/unknown-now.json" });
  await week(unknown).getByRole("listitem").nth(6).getByRole("paragraph").waitFor();
  const short = await observe(unknown);
  log(`- observed: ${JSON.stringify(short)}`);
  await ctx.capture("unknown-code");
  checks.push(
    ["unknown code: header reads exactly Sofia, 5°", short.header === "Sofia, 5°"],
    ["unknown code: the 7 forecast lines show and no Forecast unavailable", same(short.lines, lines) && short.status.length === 0],
  );

  const failed = await openWeek(ctx, "christmas-week", { openMeteo: "fail" });
  await failed.getByRole("status").waitFor();
  const bad = await observe(failed);
  log(`- observed: ${JSON.stringify(bad)}`);
  checks.push(
    ["fail: 7 columns show with no condition, no line and no icon", bad.columns === 7 && bad.conditions.every((c) => c === null) && bad.lines.every((l) => l === null) && bad.iconsHidden === 0],
    ["fail: exactly one status line reading Forecast unavailable", same(bad.status, ["Forecast unavailable"])],
    ["fail: header reads Sofia", bad.header === "Sofia"],
  );

  const hung = await openWeek(ctx, "christmas-week", { openMeteo: "hang" });
  const before = await observe(hung);
  log(`- observed: ${JSON.stringify(before)}`);
  log("- action: fast-forward the clock 9 seconds, past the 8 second timeout");
  await hung.clock.fastForward("00:09");
  await hung.getByRole("status").waitFor();
  const after = await observe(hung);
  log(`- observed: ${JSON.stringify(after)}`);
  checks.push(
    ["hang: before the fast-forward 7 columns show and no Forecast unavailable", before.columns === 7 && before.status.length === 0 && before.header === "Sofia"],
    ["hang: after 9 seconds exactly one Forecast unavailable shows with 7 columns and header Sofia", same(after.status, ["Forecast unavailable"]) && after.columns === 7 && after.header === "Sofia" && after.conditions.every((c) => c === null)],
  );
  return checks;
}

async function driveLive(ctx) {
  const page = await openWeek(ctx);
  await page
    .waitForFunction(() => /Sofia, -?\d+° and /.test(document.querySelector("header")?.textContent ?? "") || document.querySelector('[role="status"]') !== null, undefined, { timeout: 20_000 })
    .catch(() => {});
  const observed = await observe(page);
  ctx.log(`- observed: ${JSON.stringify(observed)}`);
  await ctx.capture();
  return [
    ["7 day columns", observed.columns === 7],
    ["every column has a forecast line like Cloudy, -1° to 6°", observed.lines.every((line) => line !== null && forecastLine.test(line))],
    ["each column's fill matches its condition", observed.conditions.every((condition, i) => condition in fills && observed.backgrounds[i] === fills[condition])],
    ["header weather reads Sofia, <t>° and <condition>", headerWeather.test(observed.header)],
    ["no Forecast unavailable line", observed.status.length === 0],
  ];
}

export default function driveForecast(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
