import { expect, test } from "@playwright/test";

test("the page shows Almanac in English with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Almanac");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Almanac"]);
  expect(errors).toEqual([]);
});
