export function isTabVisible(): boolean {
  return document.visibilityState === "visible";
}

export function onTabWake(listener: () => void): () => void {
  const handler = () => {
    if (isTabVisible()) listener();
  };
  document.addEventListener("visibilitychange", handler);
  window.addEventListener("online", handler);
  return () => {
    document.removeEventListener("visibilitychange", handler);
    window.removeEventListener("online", handler);
  };
}
