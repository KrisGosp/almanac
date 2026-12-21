import { useEffect, useState } from "react";
import type { SofiaDate } from "../domain/dates";
import { parseHolidays, yearsOf, type Holiday } from "../domain/holidays";
import { getJson } from "../platform/http";

const requests = new Map<number, Promise<readonly Holiday[] | undefined>>();

function holidaysOf(year: number) {
  let request = requests.get(year);
  if (!request) {
    request = getJson(`https://date.nager.at/api/v3/PublicHolidays/${year}/BG`).then(parseHolidays);
    requests.set(year, request);
  }
  return request;
}

export function useHolidays(week: readonly SofiaDate[]): readonly Holiday[] {
  const [loaded, setLoaded] = useState<ReadonlyMap<number, readonly Holiday[]>>(new Map());
  const years = yearsOf(week).join(",");
  useEffect(() => {
    let mounted = true;
    for (const year of years.split(",").map(Number)) {
      void holidaysOf(year).then((holidays) => {
        if (mounted && holidays) setLoaded((before) => new Map(before).set(year, holidays));
      });
    }
    return () => {
      mounted = false;
    };
  }, [years]);
  return [...loaded.values()].flat();
}
