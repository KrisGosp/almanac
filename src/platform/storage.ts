export const STORAGE_KEY = "almanac";

export function readRaw(): string | null {
  return localStorage.getItem(STORAGE_KEY);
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
