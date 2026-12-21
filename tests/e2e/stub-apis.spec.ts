import { expect, test } from "@playwright/test";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";

test("console errors skip only the API requests a scenario fails on purpose", async ({ page }, testInfo) => {
  test.skip(!["Desktop Chrome", "Desktop Safari"].includes(testInfo.project.name), "a test of the support module, run in one profile per engine");
  const errors = consoleErrors(page);
  await stubApis(page, "christmas-week", { openMeteo: "fail" });
  await page.goto("/");

  const failedLoad = page.waitForEvent("console", (message) => message.type() === "error");
  const status = await page.evaluate(() => fetch("https://api.open-meteo.com/v1/forecast").then((response) => response.status));
  expect(status).toBe(500);
  expect((await failedLoad).location().url).toBe("https://api.open-meteo.com/v1/forecast");
  expect(errors).toEqual([]);

  await page.evaluate(() => fetch("https://example.com/").catch(() => undefined));
  expect(errors).toContain("aborted external request: https://example.com/");
});
