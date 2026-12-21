import { expect, test } from "@playwright/test";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";

test("console errors skip only the API requests a scenario fails on purpose", async ({ page }, testInfo) => {
  test.skip(!["Desktop Chrome", "Desktop Safari"].includes(testInfo.project.name), "a test of the support module, run in one profile per engine");
  const errors = consoleErrors(page);
  await stubApis(page, "christmas-week", { openMeteo: "fail" });
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Forecast unavailable");

  const probe = "https://api.open-meteo.com/v1/forecast";
  const failedLoad = page.waitForEvent("console", (message) => message.type() === "error" && message.location().url === probe);
  const status = await page.evaluate((url) => fetch(url).then((response) => response.status), probe);
  expect(status).toBe(500);
  expect((await failedLoad).location().url).toBe(probe);
  expect(errors).toEqual([]);

  await page.evaluate(() => fetch("https://example.com/").catch(() => undefined));
  expect(errors).toContain("aborted external request: https://example.com/");
});
