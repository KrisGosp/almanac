import { chooseCity, parseCities } from "../../domain/city";
import type { City } from "../../domain/data";
import { getJson } from "../../platform/http";
import { change } from "../useAlmanac";

export const cityActions = {
  /** Undefined when the search failed. */
  search: async (name: string): Promise<readonly City[] | undefined> => {
    const answer = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&language=en&format=json`);
    return answer.status === "ok" ? parseCities(answer.json) : undefined;
  },
  choose: (city: City) => change((data) => chooseCity(data, city)),
};
