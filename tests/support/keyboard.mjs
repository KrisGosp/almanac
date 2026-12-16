export function tabKey(browserName) {
  return browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
}
