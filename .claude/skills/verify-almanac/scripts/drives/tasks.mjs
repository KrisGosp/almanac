import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tabTo } from "../../../../../tests/support/keyboard.mjs";
import { watchWrites } from "../../../../../tests/support/writes.mjs";

const days = {
  Mon: ["Monday 21 December", "Mon 21", "2026-12-21"],
  Tue: ["Tuesday 22 December", "Tue 22", "2026-12-22"],
  Thu: ["Thursday 24 December", "Thu 24", "2026-12-24"],
  Sat: ["Saturday 26 December", "Sat 26", "2026-12-26"],
};
const list = (page, day) => page.getByRole("list", { name: `Tasks, ${days[day][0]}` });
const rows = (page, day) => list(page, day).getByRole("listitem");
const field = (page, day) => page.getByRole("textbox", { name: `Add a task, ${days[day][0]}` });
const column = (page, day) => page.locator("li.day", { has: page.getByRole("heading", { name: days[day][1] }) });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const empty = { version: 1, tasks: [], habits: [], timer: { kind: "idle", taskId: null }, sessions: [] };
const seeded = (...tasks) => ({ ...empty, tasks: tasks.map(([title, day, done = false], i) => ({ id: `seed-${i}`, title, day, done })) });

async function stored(page) {
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem("almanac.v2")));
  return data.tasks.map(({ title, day, done }) => ({ title, day, done }));
}

async function titlesIn(page, day) {
  return rows(page, day).getByRole("checkbox").evaluateAll((boxes) => boxes.map((box) => box.labels[0].textContent));
}

async function add(page, day, title) {
  await field(page, day).fill(title);
  await field(page, day).press("Enter");
  await rows(page, day).filter({ hasText: title }).first().waitFor();
}

async function driveLocal(ctx) {
  const checks = [];
  const goto = async (page) => {
    await page.goto(ctx.url + "/");
    await field(page, "Tue").waitFor();
  };

  ctx.log("\n### add, tick, untick, move, delete (christmas-week)");
  const page = await ctx.open({ scenario: "christmas-week" });
  await goto(page);
  ctx.log("- action: Tab to the Tue add field, type `Buy the tree`, press Enter");
  await tabTo(page, field(page, "Tue"));
  await page.keyboard.type("Buy the tree");
  await page.keyboard.press("Enter");
  await rows(page, "Tue").filter({ hasText: "Buy the tree" }).waitFor();
  const row = rows(page, "Tue").first();
  const box = row.getByRole("checkbox", { name: "Buy the tree" });
  let seen = { tue: await titlesIn(page, "Tue"), stored: await stored(page) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["add: Buy the tree shows under Tue and is stored on 2026-12-22, not done", same(seen.tue, ["Buy the tree"]) && same(seen.stored, [{ title: "Buy the tree", day: days.Tue[2], done: false }])]);

  ctx.log("- action: tick it");
  await box.check();
  seen = { checked: await box.isChecked(), stored: await stored(page) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["tick: the box is checked and stored done is true", seen.checked && seen.stored[0].done === true]);

  ctx.log("- action: untick it");
  await box.uncheck();
  seen = { checked: await box.isChecked(), stored: await stored(page) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["untick: the box is clear and stored done is false", !seen.checked && seen.stored[0].done === false]);

  ctx.log("- action: Move to day -> Thu 24");
  await row.getByRole("combobox", { name: "Move to day" }).selectOption({ label: days.Thu[1] });
  await rows(page, "Thu").filter({ hasText: "Buy the tree" }).waitFor();
  seen = { tue: await titlesIn(page, "Tue"), thu: await titlesIn(page, "Thu"), stored: await stored(page) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  await ctx.capture();
  checks.push(["move: the task shows under Thu, not Tue, and stored day is 2026-12-24", same(seen.tue, []) && same(seen.thu, ["Buy the tree"]) && seen.stored[0].day === days.Thu[2]]);

  ctx.log("- action: Delete");
  await rows(page, "Thu").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("checkbox").first().waitFor({ state: "detached" });
  seen = { checkboxes: await page.getByRole("checkbox").count(), stored: await stored(page) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["delete: no task shows and none is stored", seen.checkboxes === 0 && seen.stored.length === 0]);

  if (["Desktop Chrome", "Desktop Safari"].includes(ctx.profile)) {
    ctx.log("\n### drag Mon -> Sat");
    const drag = await ctx.open({ scenario: "christmas-week", saved: seeded(["Drag me", days.Mon[2]]) });
    await goto(drag);
    ctx.log("- action: drag `Drag me` from the Mon column onto the Sat column");
    await rows(drag, "Mon").getByText("Drag me").dragTo(column(drag, "Sat"));
    await rows(drag, "Sat").filter({ hasText: "Drag me" }).waitFor();
    seen = { mon: await titlesIn(drag, "Mon"), sat: await titlesIn(drag, "Sat"), stored: await stored(drag) };
    ctx.log(`- observed: ${JSON.stringify(seen)}`);
    checks.push(["drag: the task shows under Sat and its stored day is 2026-12-26", same(seen.mon, []) && same(seen.sat, ["Drag me"]) && seen.stored[0].day === days.Sat[2]]);

    ctx.log("\n### drop on the day a task already shows on");
    const still = await ctx.open({ scenario: "christmas-week", saved: seeded(["Late", "2026-12-19"], ["Stays on Tuesday", days.Tue[2]]) });
    await goto(still);
    const counts = await watchWrites(still);
    const drop = async (title, from, to, drops) => {
      ctx.log(`- action: drag \`${title}\` from the ${from} column onto the ${to} column`);
      await rows(still, from).getByText(title).dragTo(column(still, to));
      for (let wait = 0; wait < 20 && (await counts()).drops < drops; wait++) await still.waitForTimeout(100);
      const result = { ...(await counts()), stored: await stored(still) };
      ctx.log(`- observed: ${JSON.stringify(result)}`);
      return result;
    };
    const before = await stored(still);
    seen = await drop("Stays on Tuesday", "Tue", "Tue", 1);
    checks.push(["own day: a task dropped on its own day gives 1 drop and 0 writes", seen.drops === 1 && seen.writes === 0 && same(seen.stored, before)]);
    seen = await drop("Late", "Mon", "Mon", 2);
    const carried = await rows(still, "Mon").getByText("Carried over").count();
    await ctx.capture("own-day");
    checks.push(["own day: a carried-over task dropped on today gives 1 more drop, still 0 writes, and stays carried over", seen.drops === 2 && seen.writes === 0 && carried === 1 && same(seen.stored, before)]);
    seen = await drop("Late", "Mon", "Thu", 3);
    checks.push(["other day: the same task dropped on Thu gives exactly 1 write", seen.drops === 3 && seen.writes === 1 && seen.stored[0].day === days.Thu[2]]);
  }

  ctx.log("\n### three tasks, reload, restart the browser (persistent profile)");
  const profileDir = mkdtempSync(join(ctx.outDir, "tasks-profile-"));
  let p = await ctx.open({ scenario: "christmas-week", profileDir });
  await goto(p);
  for (const title of ["First", "Second", "Third"]) await add(p, "Tue", title);
  await p.reload();
  await field(p, "Tue").waitFor();
  seen = { afterReload: await titlesIn(p, "Tue") };
  ctx.log(`- action: reload`);
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["reload: all three tasks still show", same(seen.afterReload, ["First", "Second", "Third"])]);
  ctx.log("- action: close the browser and reopen the same profile");
  await p.context().close();
  p = await ctx.open({ scenario: "christmas-week", profileDir });
  await goto(p);
  seen = { afterRestart: await titlesIn(p, "Tue") };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["restart: all three tasks still show", same(seen.afterRestart, ["First", "Second", "Third"])]);

  ctx.log("\n### before-midnight carry-over");
  const night = await ctx.open({ scenario: "before-midnight", saved: seeded(["Not yet done", days.Mon[2]]) });
  await goto(night);
  ctx.log("- action: fast-forward the clock 1 minute");
  await night.clock.fastForward("01:00");
  await night.getByRole("heading", { level: 1, name: "Week of 22 December" }).waitFor();
  const today = night.locator('[aria-current="date"]');
  seen = { h1: await night.getByRole("heading", { level: 1 }).innerText(), todayColumn: await today.innerText(), stored: await stored(night) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["before-midnight: the task shows under the new Today with Carried over, stored day unchanged", /Today/.test(seen.todayColumn) && /Not yet done/.test(seen.todayColumn) && /Carried over/.test(seen.todayColumn) && seen.stored[0].day === days.Mon[2]]);

  ctx.log("\n### unreadable saved text");
  const bad = await ctx.open({ scenario: "christmas-week", saved: { raw: "{not json", key: "almanac.v2" } });
  await goto(bad);
  await add(bad, "Tue", "After the backup");
  seen = await bad.evaluate(() => ({
    tasks: JSON.parse(localStorage.getItem("almanac.v2")).tasks.map((task) => task.title),
    backups: Object.entries(localStorage).filter(([key]) => key.startsWith("almanac.v2.backup.")),
  }));
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["backup: almanac.v2.backup.<ms> holds {not json and almanac.v2 holds the new task", seen.backups.length === 1 && /^almanac\.v2\.backup\.\d+$/.test(seen.backups[0][0]) && seen.backups[0][1] === "{not json" && same(seen.tasks, ["After the backup"])]);

  ctx.log("\n### two pages in one context");
  const one = await ctx.open({ scenario: "christmas-week" });
  await goto(one);
  const two = await ctx.open({ scenario: "christmas-week", sameContextAs: one });
  await goto(two);
  await add(one, "Tue", "From page one");
  await rows(two, "Tue").filter({ hasText: "From page one" }).waitFor();
  await add(two, "Tue", "From page two");
  await rows(one, "Tue").filter({ hasText: "From page two" }).waitFor();
  seen = { one: await titlesIn(one, "Tue"), two: await titlesIn(two, "Tue"), stored: (await stored(one)).map((task) => task.title) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["two pages: both pages show both tasks and the key holds both", same(seen.one, seen.two) && same(seen.stored, ["From page one", "From page two"]) && seen.one.length === 2]);

  ctx.log("\n### all three APIs fail");
  const fail = await ctx.open({ scenario: "christmas-week", overrides: { openMeteo: "fail", nager: "fail", dummyjson: "fail" } });
  await goto(fail);
  await add(fail, "Tue", "Still works");
  await rows(fail, "Tue").getByRole("checkbox", { name: "Still works" }).check();
  await rows(fail, "Tue").getByRole("combobox", { name: "Move to day" }).selectOption({ label: days.Thu[1] });
  await rows(fail, "Thu").filter({ hasText: "Still works" }).waitFor();
  seen = { status: await fail.getByRole("status").allInnerTexts(), thu: await titlesIn(fail, "Thu"), stored: await stored(fail) };
  ctx.log(`- observed: ${JSON.stringify(seen)}`);
  checks.push(["fail: add, tick and move work with every API failing", same(seen.status, ["Forecast unavailable"]) && same(seen.stored, [{ title: "Still works", day: days.Thu[2], done: true }])]);
  return checks;
}

async function driveLive(ctx) {
  const page = await ctx.open();
  ctx.log(`- action: open ${ctx.url}/ with the real clock and APIs`);
  await page.goto(ctx.url + "/");
  const field = page.getByRole("textbox", { name: /^Add a task, / }).first();
  await field.waitFor();
  const title = `Drive check ${Date.now()}`;
  ctx.log(`- action: add \`${title}\` to the first column, then reload`);
  await field.fill(title);
  await field.press("Enter");
  const box = page.getByRole("checkbox", { name: title });
  await box.waitFor();
  await page.reload();
  await box.waitFor();
  ctx.log(`- observed: ${JSON.stringify({ shownAfterReload: await box.count() })}`);
  await ctx.capture();
  const checks = [["live: the added task is still there after a reload", (await box.count()) === 1]];
  ctx.log("- action: delete it");
  await page.locator("li.task", { has: box }).getByRole("button", { name: "Delete" }).click();
  await box.waitFor({ state: "detached" });
  checks.push(["live: the drive deleted its task", (await box.count()) === 0]);
  return checks;
}

export default function driveTasks(ctx) {
  return ctx.live ? driveLive(ctx) : driveLocal(ctx);
}
