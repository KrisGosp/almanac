export const STORAGE_KEY = "almanac.v2";
const MVP_KEY = "almanac";

export function readRaw(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

/** What the MVP saved. Nothing writes to its key, so a tab still open on the MVP keeps working and cannot damage the new data. */
export function readMvpRaw(): string | null {
  return localStorage.getItem(MVP_KEY);
}

export function writeRaw(value: string): void {
  localStorage.setItem(STORAGE_KEY, value);
}

export function backupRaw(value: string, nowMs: number): void {
  localStorage.setItem(`${STORAGE_KEY}.backup.${nowMs}`, value);
}

export function onExternalChange(listener: () => void): () => void {
  const handler = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
