import { dayIn, type Day } from "../domain/dates";
import { useAlmanac } from "./useAlmanac";
import { useNow } from "./useNow";

/** Today in the chosen city, or null until the page runs in the browser. */
export function useToday(): Day | null {
  const { city } = useAlmanac();
  const now = useNow();
  return now === null ? null : dayIn(city.timeZone, now);
}
