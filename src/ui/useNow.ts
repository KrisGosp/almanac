import { useSyncExternalStore } from "react";

const minute = 60_000;

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, minute);
  return () => clearInterval(id);
}

function getSnapshot() {
  return Math.floor(Date.now() / minute) * minute;
}

function getServerSnapshot() {
  return null;
}

export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
