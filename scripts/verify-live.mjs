import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "@playwright/test";

const usage = "usage: npm run verify:live -- <url>   for example https://almanac.example.com";
const given = process.argv[2];
if (!given || !/^https?:\/\/[^/\s]+/.test(given)) {
  console.error(given ? `invalid url ${given}\n${usage}` : usage);
  process.exit(1);
}
const url = given.replace(/\/+$/, "");

const engines = [
  { name: "Chromium", launcher: chromium, profiles: [{ kind: "desktop", device: "Desktop Chrome" }, { kind: "phone", device: "Pixel 7" }] },
  { name: "WebKit", launcher: webkit, profiles: [{ kind: "desktop", device: "Desktop Safari" }, { kind: "phone", device: "iPhone 14" }] },
];

const forecastLine = /^(Clear|Cloudy|Rain|Snow), -?\d+° to -?\d+°$/;
const headerWeather = /^Sofia, -?\d+° and (clear|cloudy|rain|snow)$/;

const week = (page) => page.getByRole("list", { name: "This week" }).getByRole("listitem");

// Each check returns { ok, observed }. Later PRs append theirs here.
const checks = [
  {
    name: "7 day columns in the list This week",
    async run(page) {
      const count = await week(page).count();
      return { ok: count === 7, observed: count };
    },
  },
  {
    name: "every column has a forecast line like Cloudy, -1° to 6°",
    async run(page) {
      const columns = await week(page).evaluateAll((items) => items.map((item) => item.querySelector("p")?.textContent ?? null));
      return { ok: columns.length === 7 && columns.every((line) => line !== null && forecastLine.test(line)), observed: columns };
    },
  },
  {
    name: "header weather reads Sofia, <t>° and <condition>",
    async run(page) {
      const text = await page.getByRole("banner").getByText(/^Sofia/).first().innerText();
      return { ok: headerWeather.test(text), observed: text };
    },
  },
];

async function settle(page) {
  await page
    .waitForFunction(() => /Sofia, -?\d+° and /.test(document.querySelector("header")?.textContent ?? "") || document.querySelector('[role="status"]') !== null, undefined, { timeout: 20_000 })
    .catch(() => {});
}

const shots = "artifacts/verify-live";
mkdirSync(shots, { recursive: true });
let failed = 0;
const report = (ok, name, observed) => {
  if (!ok) failed++;
  console.log(`  ${ok ? "PASS" : "FAIL"} ${name}\n    observed: ${JSON.stringify(observed)}`);
};

console.log(`verify:live ${url}/ (real clock, real APIs)`);
for (const { name: engine, launcher, profiles } of engines) {
  const browser = await launcher.launch();
  try {
    for (const { kind, device } of profiles) {
      console.log(`\n${engine} ${kind} (${device})`);
      const context = await browser.newContext({ ...devices[device] });
      context.setDefaultTimeout(10_000);
      const page = await context.newPage();
      const errors = [];
      page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
      page.on("pageerror", (error) => errors.push(error.message));
      try {
        await page.goto(`${url}/`);
        await week(page).nth(6).waitFor({ timeout: 20_000 }).catch(() => {});
        await settle(page);
        for (const check of checks) {
          try {
            const { ok, observed } = await check.run(page);
            report(ok, check.name, observed);
          } catch (error) {
            report(false, check.name, `threw: ${error.message.split("\n")[0]}`);
          }
        }
        const file = `${shots}/${engine.toLowerCase()}-${kind}.png`;
        await page.screenshot({ path: file, fullPage: true });
        console.log(`  screenshot: ${file}`);
      } catch (error) {
        report(false, "page loads", error.message.split("\n")[0]);
      }
      report(errors.length === 0, "no console errors or page errors", errors);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

console.log(failed === 0 ? "\nRESULT PASS" : `\nRESULT FAIL (${failed} checks)`);
process.exit(failed === 0 ? 0 : 1);
