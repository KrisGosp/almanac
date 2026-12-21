import { useEffect } from "react";
import { sofiaDate } from "../../domain/dates";
import { complete, elapsedMs, focusOf, pickable, remainingMs, remainingText, sessionMs, todaySummary } from "../../domain/focus";
import { change, useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";

export function useTimer() {
  const data = useAlmanac();
  const timer = focusOf(data);
  const running = timer.kind === "running";
  const now = useNow(running ? 1000 : undefined, running ? timer.startedAtMs - timer.bankedMs : undefined);
  const task = data.tasks.find((entry) => entry.id === timer.taskId);

  const finished = now !== null && running && elapsedMs(timer, now) >= sessionMs;
  useEffect(() => {
    if (finished) change((current) => complete(current, Date.now()));
  }, [finished]);

  const today = now === null ? null : sofiaDate(now);
  const remaining = now === null ? sessionMs : remainingMs(timer, now);
  return {
    timer,
    task,
    today,
    remainingText: remainingText(remaining),
    percent: Math.round(((sessionMs - remaining) / sessionMs) * 100),
    summary: today === null ? "" : todaySummary(data, today),
    choices: today === null ? [] : pickable(data, today),
  };
}
