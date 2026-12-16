import { expect, test } from "@playwright/test";
import { consoleErrors, stubApis } from "../support/stub-apis.mjs";

test("the page shows the Almanac brand in English with no console errors", async ({ page }) => {
  const errors = consoleErrors(page);
  await stubApis(page, "christmas-week");
  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Almanac");
  await expect(page.getByRole("banner").getByText("Almanac", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
