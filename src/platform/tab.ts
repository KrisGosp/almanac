export function isTabVisible(): boolean {
  return document.visibilityState === "visible";
}

/** Calls the listener when the tab becomes visible, and when the browser comes online while the tab is visible. */
export function onTabWake(listener: () => void): () => void {
  const handler = () => {
    // useNow hears the same visibilitychange. The microtask lets React render the new day first, so a past day's request has no user left.
    if (isTabVisible()) queueMicrotask(listener);
  };
  document.addEventListener("visibilitychange", handler);
  window.addEventListener("online", handler);
  return () => {
    document.removeEventListener("visibilitychange", handler);
    window.removeEventListener("online", handler);
  };
}
