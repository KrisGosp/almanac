import type { SofiaDate } from "./dates";

export type Condition = "clear" | "cloudy" | "rain" | "snow";

const wmoRanges: readonly (readonly [Condition, number, number])[] = [
  ["clear", 0, 1],
  ["cloudy", 2, 3],
  ["cloudy", 45, 45],
  ["cloudy", 48, 48],
  ["rain", 51, 67],
  ["rain", 80, 82],
  ["rain", 95, 99],
  ["snow", 71, 77],
  ["snow", 85, 86],
];

export function conditionOf(wmoCode: number): Condition | undefined {
  if (!Number.isInteger(wmoCode)) return undefined;
  return wmoRanges.find(([, from, to]) => wmoCode >= from && wmoCode <= to)?.[0];
}

export type DayForecast = { day: SofiaDate; condition: Condition; minC: number; maxC: number };
export type Forecast = { nowC: number; nowCondition: Condition; days: readonly DayForecast[] };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isTemperature = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isDate = (value: unknown): value is SofiaDate => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

export function parseForecast(json: unknown): Forecast | undefined {
  if (!isRecord(json) || !isRecord(json.current) || !isRecord(json.daily)) return undefined;
  const { current, daily } = json;
  const nowCondition = typeof current.weather_code === "number" ? conditionOf(current.weather_code) : undefined;
  if (!isTemperature(current.temperature_2m) || nowCondition === undefined) return undefined;

  const { time, weather_code: codes, temperature_2m_max: max, temperature_2m_min: min } = daily;
  if (!Array.isArray(time) || !time.every(isDate)) return undefined;
  if (!Array.isArray(codes) || !Array.isArray(max) || !Array.isArray(min)) return undefined;
  if (codes.length !== time.length || max.length !== time.length || min.length !== time.length) return undefined;

  const days: DayForecast[] = [];
  time.forEach((day, i) => {
    const condition = typeof codes[i] === "number" ? conditionOf(codes[i]) : undefined;
    if (condition !== undefined && isTemperature(min[i]) && isTemperature(max[i])) days.push({ day, condition, minC: min[i], maxC: max[i] });
  });
  return { nowC: current.temperature_2m, nowCondition, days };
}
