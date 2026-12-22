export async function setTabVisible(page, visible) {
  await page.evaluate((shown) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (shown ? "visible" : "hidden") });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => !shown });
    document.dispatchEvent(new Event("visibilitychange"));
  }, visible);
}

export async function comeOnline(page) {
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
}
