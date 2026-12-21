import { useMemo, useSyncExternalStore } from "react";

const minute = 60_000;

function sourceFor(stepMs: number, phaseMs: number) {
  const snapshot = () => phaseMs + Math.floor((Date.now() - phaseMs) / stepMs) * stepMs;
  const subscribe = (onChange: () => void) => {
    let id: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const sinceBoundary = (((Date.now() - phaseMs) % stepMs) + stepMs) % stepMs;
      id = setTimeout(() => {
        onChange();
        schedule();
      }, stepMs - sinceBoundary);
    };
    schedule();
    document.addEventListener("visibilitychange", onChange);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", onChange);
    };
  };
  return { subscribe, snapshot };
}

function getServerSnapshot() {
  return null;
}

/** Now, floored to a step boundary of the given phase. The default is the start of the minute. */
export function useNow(stepMs = minute, phaseMs = 0): number | null {
  const { subscribe, snapshot } = useMemo(() => sourceFor(stepMs, phaseMs), [stepMs, phaseMs]);
  return useSyncExternalStore(subscribe, snapshot, getServerSnapshot);
}
