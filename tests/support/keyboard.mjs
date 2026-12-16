export function tabKey(page) {
  return page.context().browser().browserType().name() === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
}

export async function tabTo(page, target) {
  const key = tabKey(page);
  for (let presses = 0; presses < 20; presses++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(key);
  }
  throw new Error(`${key} never reached ${target}`);
}
