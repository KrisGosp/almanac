import { useState } from "react";
import type { City } from "../domain/data";
import type { Day } from "../domain/dates";
import { parseForecast, type Forecast } from "../domain/weather";
import { useRemote, type Remote } from "./remote";

const urlFor = ({ latitude, longitude, timeZone }: City) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min&current=temperature_2m,weather_code&forecast_days=7&timezone=${encodeURIComponent(timeZone)}`;

export type LatestForecast = { status: Remote<Forecast>["status"]; latest: Forecast | undefined };

/** After midnight the last forecast stays until the new one is here. After a change of city it goes at once. */
export function useForecast(city: City, today: Day | null): LatestForecast {
  const url = urlFor(city);
  const remote = useRemote(today === null ? null : { key: `forecast ${url} ${today}`, url, parse: parseForecast });
  const [latest, setLatest] = useState<{ url: string; forecast: Forecast }>();
  if (remote.status === "ok" && remote.value !== latest?.forecast) setLatest({ url, forecast: remote.value });
  return { status: remote.status, latest: latest?.url === url ? latest.forecast : undefined };
}
