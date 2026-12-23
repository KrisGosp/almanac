import type { Day } from "../domain/dates";
import { parseHolidays, yearsOf, type Holiday } from "../domain/holidays";
import { useRemote, type ApiRequest } from "./remote";

/** Null means that the service does not cover the country. */
const requestFor = (countryCode: string, year: number): ApiRequest<readonly Holiday[] | null> => ({
  key: `holidays ${countryCode} ${year}`,
  url: `https://date.nager.at/api/v3/PublicHolidays/${year}/${encodeURIComponent(countryCode)}`,
  parse: parseHolidays,
  whenEmpty: null,
});

export function useHolidays(countryCode: string, week: readonly Day[]): { holidays: readonly Holiday[]; isCovered: boolean } {
  const years = yearsOf(week);
  const first = useRemote(requestFor(countryCode, years[0]));
  const last = useRemote(requestFor(countryCode, years[years.length - 1]));
  const remotes = years.length === 1 ? [first] : [first, last];
  return {
    holidays: remotes.flatMap((remote) => (remote.status === "ok" ? (remote.value ?? []) : [])),
    isCovered: !remotes.every((remote) => remote.status === "ok" && remote.value === null),
  };
}
