import { isObj, parseCity, type AlmanacData, type City } from "./data";

const maxResults = 5;

/** A populated place with a country and a usable time zone. `parseCity` has the last word, so a city that can be chosen can always be read back from the saved data. */
function parseResult(item: unknown): City | undefined {
  if (!isObj(item) || typeof item.feature_code !== "string" || !item.feature_code.startsWith("PPL")) return undefined;
  if (!item.name || !item.country || !item.country_code) return undefined;
  return parseCity({
    name: item.name,
    region: item.admin1 || null,
    country: item.country,
    countryCode: item.country_code,
    latitude: item.latitude,
    longitude: item.longitude,
    timeZone: item.timezone,
  });
}

/** The cities of a search answer, at most 5. The service leaves `results` out when nothing matches. */
export function parseCities(json: unknown): readonly City[] | undefined {
  if (!isObj(json)) return undefined;
  const { results = [] } = json;
  if (!Array.isArray(results)) return undefined;
  return results.flatMap((item) => parseResult(item) ?? []).slice(0, maxResults);
}

/** The search gives Sofia slightly other coordinates and a region that the default city lacks, so the same place is within about a kilometre. */
function isSameCity(a: City, b: City): boolean {
  const isNear = (from: number, to: number) => Math.abs(from - to) < 0.01;
  return a.name === b.name && a.countryCode === b.countryCode && isNear(a.latitude, b.latitude) && isNear(a.longitude, b.longitude);
}

export function chooseCity(data: AlmanacData, city: City): AlmanacData {
  return isSameCity(data.city, city) ? data : { ...data, city };
}
