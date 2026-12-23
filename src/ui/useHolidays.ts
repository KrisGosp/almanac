import type { SofiaDate } from "../domain/dates";
import { parseHolidays, yearsOf, type Holiday } from "../domain/holidays";
import { useRemote, type ApiRequest } from "./remote";

const requestFor = (year: number): ApiRequest<readonly Holiday[]> => ({
  key: `holidays BG ${year}`,
  url: `https://date.nager.at/api/v3/PublicHolidays/${year}/BG`,
  parse: parseHolidays,
});

export function useHolidays(week: readonly SofiaDate[]): readonly Holiday[] {
  const years = yearsOf(week);
  const first = useRemote(requestFor(years[0]));
  const last = useRemote(requestFor(years[years.length - 1]));
  const remotes = years.length === 1 ? [first] : [first, last];
  return remotes.flatMap((remote) => (remote.status === "ok" ? remote.value : []));
}
