import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { devices, expect, test, type Page, type Response } from "@playwright/test";

const budget = 190_000;
const allowedGrowth = 25_000;
const mainBytes = process.env.PERF_MAIN_BYTES;
const forecastFixture = fileURLToPath(new URL("../../fixtures/open-meteo/2026-12-21.json", import.meta.url));

async function stubForecast(page: Page) {
  await page.route("https://api.open-meteo.com/**", (route) =>
    route.fulfill({ path: forecastFixture, contentType: "application/json", headers: { "access-control-allow-origin": "*" } }),
  );
}

test("the scripts / loads stay within the byte budget", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  expect(mainBytes === undefined || /^\d+$/.test(mainBytes), `PERF_MAIN_BYTES must be a whole number, got ${mainBytes}`).toBe(true);
  const limit = mainBytes === undefined ? budget : Math.min(budget, Number(mainBytes) + allowedGrowth);

  await stubForecast(page);
  const scripts: Response[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") scripts.push(response);
  });

  await page.goto("/", { waitUntil: "networkidle" });

  expect(scripts.length).toBeGreaterThan(0);
  const sizes = await Promise.all(scripts.map(async (response) => gzipSync(await response.body()).length));
  const total = sizes.reduce((sum, size) => sum + size, 0);
  console.log(`perf: ${scripts.length} scripts, ${total} gzipped bytes, limit ${limit}`);
  expect(total).toBeLessThanOrEqual(limit);
});

test("7 day columns show within 1,000 ms of navigation start, median of 5 fresh loads", async ({ browser, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  const times: number[] = [];
  const requestCounts: number[] = [];
  for (let load = 0; load < 5; load++) {
    const context = await browser.newContext({ ...devices["Desktop Chrome"], baseURL });
    const page = await context.newPage();
    await stubForecast(page);
    let requests = 0;
    page.on("request", (request) => {
      if (new URL(request.url()).hostname === "api.open-meteo.com") requests++;
    });
    await page.goto("/", { waitUntil: "commit" });
    const shown = await page.waitForFunction(
      () => {
        const week = document.querySelector('ol[aria-label="This week"]');
        const visible = week ? [...week.querySelectorAll(":scope > li")].filter((column) => column.checkVisibility()) : [];
        return visible.length === 7 && performance.now();
      },
      undefined,
      { polling: "raf" },
    );
    times.push(Math.round((await shown.jsonValue()) as number));
    await page.getByRole("list", { name: "This week" }).getByRole("listitem").first().getByRole("paragraph").waitFor();
    requestCounts.push(requests);
    await context.close();
  }
  const median = [...times].sort((a, b) => a - b)[2];
  console.log(`perf: 7 columns visible at ${times.join(", ")} ms after navigation start, median ${median} ms, limit 1000; Open-Meteo requests per load ${requestCounts.join(", ")}, limit 1`);
  expect(median).toBeLessThanOrEqual(1000);
  expect(Math.max(...requestCounts)).toBeLessThanOrEqual(1);
});
