const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const nav = (page, view) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: view, exact: true });
const hydrated = (page) => page.getByRole("heading", { level: 1, name: /^Week of / }).waitFor();
const cell = (page, name, label) => page.getByRole("button", { name: `${name}, ${label}`, exact: true });

const weekend = ["Sat 19 December", "Sun 20 December"];

async function look(page) {
  return page.evaluate(() => ({
    streaks: [...document.querySelectorAll(".habit-streak")].map((element) => element.textContent),
    standing: [...document.querySelectorAll(".habit-row p")].map((element) => element.textContent),
    done: [...document.querySelectorAll(".habit-row")].map((element) => element.dataset.done === "true"),
    days: [...document.querySelectorAll('.habit-row .habit-day[aria-pressed="true"]')].map((button) => button.title),
    pressed: [...document.querySelectorAll(".habit .habit-cell")].map((button, index) => (button.getAttribute("aria-pressed") === "true" ? index % 28 : -1)).filter((index) => index >= 0),
    stored: JSON.parse(localStorage.getItem("almanac.v2") ?? '{"habits":[]}').habits.map(({ name, doneDays }) => ({ name, doneDays })),
  }));
}

async function driveLocal(ctx) {
  const checks = [];
  const log = async (page, action) => {
    ctx.log(`- action: ${action}`);
    const seen = await look(page);
    ctx.log(`- observed: ${JSON.stringify(seen)}`);
    return seen;
  };

  ctx.log("\n### add, tick, untick, reload, plan, delete (christmas-week)");
  const page = await ctx.open({ scenario: "christmas-week" });
  await page.goto(ctx.url + "/");
  await hydrated(page);
  await nav(page, "Habits").click();
  await page.getByRole("heading", { level: 1, name: "Habits" }).waitFor();
  const input = page.getByRole("textbox", { name: "Add a habit" });
  await input.fill("Run");
  await input.press("Enter");
  await page.getByText("Not started yet").waitFor();
  for (const label of ["Sat 19 December", "Sun 20 December", "today"]) await cell(page, "Run", label).click();
  await page.getByText("3 days in a row").waitFor();
  let seen = await log(page, "Habits view: add `Run`, tick 19 and 20 December and today");
  await ctx.capture("view");
  checks.push(["add and tick: `3 days in a row`, a done row, 19 and 20 December pressed, three days stored", same(seen.standing, ["3 days in a row"]) && same(seen.done, [true]) && same(seen.days, weekend) && same(seen.stored, [{ name: "Run", doneDays: ["2026-12-19", "2026-12-20", "2026-12-21"] }])]);

  await cell(page, "Run", "today").click();
  await page.getByText("Tick today to make it 3 days").waitFor();
  seen = await log(page, "untick today");
  checks.push(["untick: `Tick today to make it 3 days`, the row is not done, 19 and 20 December pressed", same(seen.standing, ["Tick today to make it 3 days"]) && same(seen.done, [false]) && same(seen.days, weekend)]);

  await cell(page, "Run", "Mon 23 November").click();
  await page.getByRole("button", { name: "Run, Mon 23 November", exact: true, pressed: true }).waitFor();
  seen = await log(page, "tick 23 November, the oldest day");
  checks.push(["oldest day: 23 November is pressed and stored", same(seen.days, [...weekend, "Mon 23 November"]) && seen.stored[0].doneDays[0] === "2026-11-23"]);
  await cell(page, "Run", "Mon 23 November").click();
  await page.getByRole("button", { name: "Run, Mon 23 November", exact: true, pressed: false }).waitFor();

  await page.reload();
  await hydrated(page);
  await nav(page, "Habits").click();
  await page.getByText("Tick today to make it 3 days").waitFor();
  seen = await log(page, "reload, open the Habits view");
  checks.push(["reload: the line and the days are unchanged", same(seen.standing, ["Tick today to make it 3 days"]) && same(seen.days, weekend) && seen.stored[0].doneDays.length === 2]);

  await nav(page, "Plan").click();
  const heading = page.getByRole("heading", { level: 2, name: "Habits, last four weeks" });
  await heading.waitFor();
  await page.getByText("2 day streak").waitFor();
  seen = await log(page, "open the Plan view");
  await ctx.capture();
  checks.push(["plan: heading `Habits, last four weeks`, the same days as the Habits view, no Delete button", (await heading.count()) === 1 && same(seen.streaks, ["2 day streak"]) && same(seen.pressed, [25, 26]) && (await page.getByRole("button", { name: "Delete Run" }).count()) === 0]);

  await cell(page, "Run", "Fri 18 December").click();
  await page.getByText("3 day streak").waitFor();
  await nav(page, "Habits").click();
  await page.getByText("Tick today to make it 4 days").waitFor();
  seen = await log(page, "tick 18 December in the Plan panel, open the Habits view");
  checks.push(["plan tick: the Habits view reads `Tick today to make it 4 days` with 18, 19 and 20 December pressed", same(seen.standing, ["Tick today to make it 4 days"]) && same(seen.days, ["Fri 18 December", ...weekend]) && seen.stored[0].doneDays.length === 3]);

  await page.getByRole("button", { name: "Delete Run" }).click();
  await page.getByRole("list", { name: "Habits" }).waitFor({ state: "detached" });
  await nav(page, "Plan").click();
  await page.getByText("No habits yet. Add one in the Habits view.").waitFor();
  seen = await log(page, "Delete Run, open the Plan view");
  checks.push(["delete: Run is gone from both views and from the stored data", seen.streaks.length === 0 && seen.stored.length === 0]);
  return checks;
}

async function driveLive(ctx) {
  const page = await ctx.open();
  ctx.log(`- action: open ${ctx.url}/ with the real clock and APIs`);
  await page.goto(ctx.url + "/");
  await hydrated(page);
  await nav(page, "Habits").click();
  const name = `Drive check ${Date.now()}`;
  const input = page.getByRole("textbox", { name: "Add a habit" });
  await input.fill(name);
  await input.press("Enter");
  const today = cell(page, name, "today");
  ctx.log(`- action: add \`${name}\`, tick today, reload`);
  await today.click();
  await page.getByText("Started today").waitFor();
  await page.reload();
  await hydrated(page);
  await nav(page, "Habits").click();
  await page.getByText(name).waitFor();
  const seen = await page.evaluate((title) => {
    const row = [...document.querySelectorAll(".habit-row")].find((element) => element.querySelector("h2")?.textContent === title);
    return { standing: row?.querySelector("p")?.textContent, done: row?.dataset.done };
  }, name);
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  await nav(page, "Plan").click();
  await page.getByRole("heading", { level: 2, name: "Habits, last four weeks" }).waitFor();
  await ctx.capture();
  await nav(page, "Habits").click();
  const checks = [["live: the habit and its ticked day are still there after a reload", seen.standing === "Started today" && seen.done === "true"]];
  ctx.log("- action: delete it");
  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByText(name).waitFor({ state: "detached" });
  checks.push(["live: the drive deleted its habit", (await page.getByText(name).count()) === 0]);
  return checks;
}

export default function driveHabits(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
