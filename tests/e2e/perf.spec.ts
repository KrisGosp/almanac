import { gzipSync } from "node:zlib";
import { expect, test, type Response } from "@playwright/test";

const budget = 190_000;
const allowedGrowth = 25_000;
const mainBytes = process.env.PERF_MAIN_BYTES;

test("the scripts / loads stay within the byte budget", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "Desktop Chrome", "measured in Desktop Chrome only");
  expect(mainBytes === undefined || /^\d+$/.test(mainBytes), `PERF_MAIN_BYTES must be a whole number, got ${mainBytes}`).toBe(true);
  const limit = mainBytes === undefined ? budget : Math.min(budget, Number(mainBytes) + allowedGrowth);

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
