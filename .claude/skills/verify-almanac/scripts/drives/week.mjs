import { tabKey } from "../../../../../tests/support/keyboard.mjs";

const christmasWeek = ["Today Mon 21", "Tue 22", "Wed 23", "Thu 24", "Fri 25", "Sat 26", "Sun 27"];
const views = [
  ["Habits", "Habits"],
  ["Focus", "Focus"],
  ["Plan", "Week of 21 December"],
];

const week = (page) => page.getByRole("list", { name: "This week" });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function openWeek(ctx, scenario) {
  const page = await ctx.open(scenario ? { scenario } : {});
  ctx.log(`- action: open ${ctx.url}/ ${scenario ? `with scenario ${scenario}` : "with the real clock and APIs"}`);
  await page.goto(ctx.url + "/");
  await week(page).getByRole("listitem").nth(6).waitFor();
  return page;
}

async function observeWeek(page) {
  const columns = await week(page)
    .getByRole("listitem")
    .evaluateAll((items) =>
      items.map((item) => ({
        heading: item.querySelector("h2")?.textContent.replace(/\s+/g, " ").trim(),
        current: item.getAttribute("aria-current"),
        outlined: getComputedStyle(item).boxShadow.includes("inset"),
      })),
    );
  return {
    h1: await page.getByRole("heading", { level: 1 }).allInnerTexts(),
    headings: columns.map((column) => column.heading),
    current: columns.flatMap((column, i) => (column.current === "date" ? [i] : [])),
    outlined: columns.flatMap((column, i) => (column.outlined ? [i] : [])),
  };
}

async function observeView(page) {
  return {
    h1: await page.getByRole("heading", { level: 1 }).allInnerTexts(),
    pressed: await page.getByRole("navigation", { name: "Views" }).getByRole("button", { pressed: true }).allInnerTexts(),
  };
}

async function tabTo(page, key, name) {
  const target = page.getByRole("navigation", { name: "Views" }).getByRole("button", { name });
  for (let presses = 0; presses < 20; presses++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(key);
  }
  throw new Error(`${key} never reached the ${name} button`);
}

async function driveLocal(ctx) {
  const { log, capture } = ctx;
  const checks = [];

  const christmas = await openWeek(ctx, "christmas-week");
  const first = { ...(await observeWeek(christmas)), subtitle: await christmas.getByText("Monday 21 December.", { exact: true }).count() };
  log(`- observed: ${JSON.stringify(first)}`);
  await capture();
  checks.push(
    [`christmas-week columns read ${christmasWeek.join(", ")}`, same(first.headings, christmasWeek)],
    ["christmas-week only the first column is aria-current and outlined", same(first.current, [0]) && same(first.outlined, [0])],
    ["christmas-week h1 reads Week of 21 December", same(first.h1, ["Week of 21 December"])],
    ["christmas-week subtitle reads Monday 21 December.", first.subtitle === 1],
  );

  const midnight = await openWeek(ctx, "before-midnight");
  await midnight.evaluate(() => Object.assign(window, { loadedBeforeMidnight: true }));
  log(`- observed: ${JSON.stringify(await observeWeek(midnight))}`);
  log("- action: fast-forward the clock 1 minute, past Sofia midnight");
  await midnight.clock.fastForward("01:00");
  await week(midnight).getByRole("heading", { name: "Today Tue 22" }).waitFor().catch(() => {});
  const after = { ...(await observeWeek(midnight)), reloaded: !(await midnight.evaluate(() => "loadedBeforeMidnight" in window)) };
  log(`- observed: ${JSON.stringify(after)}`);
  checks.push(["before-midnight first column becomes Today Tue 22 with 7 columns and no reload", after.headings[0] === "Today Tue 22" && after.headings.length === 7 && !after.reloaded]);

  const page = await openWeek(ctx, "christmas-week");
  const key = tabKey(page.context().browser().browserType().name());
  for (const [how, act] of [
    ["mouse", (button) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: button }).click()],
    [
      `keyboard (${key}, Enter)`,
      async (button) => {
        await tabTo(page, key, button);
        await page.keyboard.press("Enter");
      },
    ],
  ]) {
    for (const [button, h1] of views) {
      log(`- action: ${how} ${button}`);
      await act(button);
      await page.getByRole("heading", { level: 1, name: h1 }).waitFor().catch(() => {});
      const view = await observeView(page);
      log(`- observed: ${JSON.stringify(view)}`);
      checks.push([`${how} ${button} shows h1 ${h1} and only ${button} pressed`, same(view.h1, [h1]) && same(view.pressed, [button])]);
    }
  }
  return checks;
}

async function driveLive(ctx) {
  const page = await openWeek(ctx);
  const observed = await observeWeek(page);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", weekday: "short", day: "numeric" }).formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  const expected = `Today ${parts.weekday} ${parts.day}`;
  ctx.log(`- observed: ${JSON.stringify({ ...observed, expectedFirst: expected })}`);
  await ctx.capture();
  return [
    ["7 day columns", observed.headings.length === 7],
    [`first column reads ${expected} (Sofia today, from the drive's own clock)`, observed.headings[0] === expected],
  ];
}

export default function driveWeek(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
