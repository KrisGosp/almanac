import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chooseCity, parseCities } from "../src/domain/city";
import { emptyData, parseData, type AlmanacData, type City, type HabitId, type TaskId } from "../src/domain/data";
import type { Day } from "../src/domain/dates";

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../fixtures/geocoding/${name}.json`, import.meta.url), "utf8"));
const tokyo: City = { name: "Tokyo", region: "Tokyo", country: "Japan", countryCode: "JP", latitude: 35.6895, longitude: 139.69171, timeZone: "Asia/Tokyo" };

describe("parseCities", () => {
  it("offers only the populated places among the results for Tokyo", () => {
    const cities = parseCities(fixture("tokyo"))!;
    expect(cities[0]).toEqual(tokyo);
    expect(cities.map(({ country }) => country)).toEqual(["Japan", "Papua New Guinea", "Nepal", "South Korea"]);
  });

  it("offers at most 5", () => {
    expect(fixture("sofia").results).toHaveLength(10);
    expect(parseCities(fixture("sofia"))).toHaveLength(5);
  });

  it("tells no match from an answer it cannot read", () => {
    expect(parseCities(fixture("none"))).toEqual([]);
    for (const body of [null, "Tokyo", [], { results: "Tokyo" }]) expect(parseCities(body)).toBeUndefined();
  });

  it("leaves out a result it cannot use and keeps the others", () => {
    const [good] = fixture("tokyo").results;
    const bad = [{ country: undefined }, { country_code: undefined }, { timezone: undefined }, { timezone: "Asia/Atlantis" }, { latitude: "35" }, { feature_code: undefined }];
    expect(parseCities({ results: [...bad.map((part) => ({ ...good, ...part })), null, good] })).toEqual([tokyo]);
    expect(parseCities({ results: [{ ...good, admin1: undefined }] })).toEqual([{ ...tokyo, region: null }]);
  });
});

describe("chooseCity", () => {
  const data: AlmanacData = {
    ...emptyData,
    tasks: [{ id: "cards" as TaskId, title: "Send cards", day: "2026-12-22" as Day, time: null, done: true }],
    habits: [{ id: "run" as HabitId, name: "Run", doneDays: ["2026-12-21" as Day] }],
    sessions: [{ task: { kind: "task", id: "cards" as TaskId }, endedAtMs: 1, minutes: 25 }],
  };

  it("changes the city and nothing else, and the result can be read back", () => {
    const next = chooseCity(data, tokyo);
    expect(next).toEqual({ ...data, city: tokyo });
    expect(parseData(JSON.parse(JSON.stringify(next)))).toEqual(next);
  });

  it("returns the same data for the city that is already chosen, also for Sofia from the search", () => {
    const next = chooseCity(data, tokyo);
    expect(chooseCity(next, { ...tokyo })).toBe(next);
    expect(chooseCity(data, parseCities(fixture("sofia"))![0])).toBe(data);
  });

  it("tells two places with one name apart", () => {
    const [, drochia, hincesti] = parseCities(fixture("sofia"))!;
    const next = chooseCity(data, drochia);
    expect(chooseCity(next, hincesti).city).toEqual(hincesti);
  });
});
