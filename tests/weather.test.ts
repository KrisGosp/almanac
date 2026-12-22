import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { conditionOf, parseForecast, type Condition } from "../src/domain/weather";

const codesOf: Record<Condition, readonly number[]> = {
  clear: [0, 1],
  cloudy: [2, 3, 45, 48],
  rain: [...range(51, 67), ...range(80, 82), ...range(95, 99)],
  snow: [...range(71, 77), 85, 86],
};

function range(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function fixture(name: string): Record<string, any> {
  return JSON.parse(readFileSync(new URL(`../fixtures/open-meteo/${name}.json`, import.meta.url), "utf8"));
}

describe("conditionOf", () => {
  it("maps every WMO code from 0 to 99 as PROJECT.md section 6 lists", () => {
    for (let code = 0; code <= 99; code++) {
      const expected = (Object.keys(codesOf) as Condition[]).find((condition) => codesOf[condition].includes(code));
      expect(conditionOf(code), `code ${code}`).toBe(expected);
    }
  });

  it("gives undefined for a code that is not an integer or is out of range", () => {
    for (const code of [1.5, 2.5, 60.1, -1, 100, NaN, Infinity]) expect(conditionOf(code), `code ${code}`).toBeUndefined();
  });
});

describe("parseForecast", () => {
  it("reads the 21 December fixture", () => {
    const forecast = parseForecast(fixture("2026-12-21"))!;
    expect(forecast.nowC).toBe(0.6);
    expect(forecast.nowCondition).toBe("cloudy");
    expect(forecast.days).toHaveLength(7);
    expect(forecast.days[0]).toEqual({ day: "2026-12-21", condition: "cloudy", minC: -1.2, maxC: 5.6 });
    expect(forecast.days[6]).toEqual({ day: "2026-12-27", condition: "rain", minC: 2.6, maxC: 7.4 });
    expect(forecast.days.map((day) => day.condition)).toEqual(["cloudy", "snow", "snow", "clear", "clear", "cloudy", "rain"]);
  });

  it("reads the 26 December fixture", () => {
    const forecast = parseForecast(fixture("2026-12-26"))!;
    expect(forecast.nowC).toBe(-0.2);
    expect(forecast.nowCondition).toBe("cloudy");
    expect(forecast.days).toHaveLength(7);
    expect(forecast.days[0]).toEqual({ day: "2026-12-26", condition: "rain", minC: -0.6, maxC: 3.1 });
    expect(forecast.days[6]).toEqual({ day: "2027-01-01", condition: "cloudy", minC: -0.2, maxC: 3.4 });
  });

  it("rejects a body with daily.time deleted", () => {
    const body = fixture("2026-12-21");
    delete body.daily.time;
    expect(parseForecast(body)).toBeUndefined();
  });

  it("rejects bodies that are not a forecast", () => {
    expect(parseForecast(undefined)).toBeUndefined();
    expect(parseForecast("rain")).toBeUndefined();
    expect(parseForecast({})).toBeUndefined();
    const noTemperature = fixture("2026-12-21");
    noTemperature.current.temperature_2m = "warm";
    expect(parseForecast(noTemperature)).toBeUndefined();
    const badDate = fixture("2026-12-21");
    badDate.daily.time[0] = "21 December";
    expect(parseForecast(badDate)).toBeUndefined();
    const short = fixture("2026-12-21");
    short.daily.temperature_2m_min.pop();
    expect(parseForecast(short)).toBeUndefined();
    const missing = fixture("2026-12-21");
    delete missing.daily.weather_code;
    expect(parseForecast(missing)).toBeUndefined();
  });

  it("leaves the current condition out when its code is unknown or missing, and keeps the rest", () => {
    const unknown = parseForecast(fixture("unknown-now"))!;
    expect(unknown.nowC).toBe(5);
    expect(unknown.nowCondition).toBeUndefined();
    expect(unknown.days).toEqual(parseForecast(fixture("2026-12-21"))!.days);
    const body = fixture("2026-12-21");
    delete body.current.weather_code;
    const missing = parseForecast(body)!;
    expect(missing.nowC).toBe(0.6);
    expect(missing.nowCondition).toBeUndefined();
    expect(missing.days).toHaveLength(7);
  });

  it("drops a day with an unmapped code and keeps the others", () => {
    const body = fixture("2026-12-21");
    body.daily.weather_code[2] = 4;
    const forecast = parseForecast(body)!;
    expect(forecast.days.map((day) => day.day)).toEqual(["2026-12-21", "2026-12-22", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
  });

  it("drops a day whose temperature is not a finite number", () => {
    const body = fixture("2026-12-21");
    body.daily.temperature_2m_max[0] = null;
    body.daily.temperature_2m_min[1] = "cold";
    expect(parseForecast(body)!.days.map((day) => day.day)).toEqual(["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
  });
});
