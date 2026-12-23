export async function watchWrites(page) {
  await page.evaluate(() => {
    const seen = { writes: 0, drops: 0 };
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) {
      seen.writes++;
      return setItem.apply(this, args);
    };
    document.addEventListener("drop", () => seen.drops++, true);
    Object.assign(window, { seenWrites: seen });
  });
  return () => page.evaluate(() => ({ ...window.seenWrites }));
}
