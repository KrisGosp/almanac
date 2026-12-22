import { useState } from "react";
import type { SofiaDate } from "../domain/dates";
import { parseForecast, type Forecast } from "../domain/weather";
import { useRemote, type Remote } from "./remote";

const url =
  "https://api.open-meteo.com/v1/forecast?latitude=42.6977&longitude=23.3219&daily=weather_code,temperature_2m_max,temperature_2m_min&current=temperature_2m,weather_code&forecast_days=7&timezone=Europe/Sofia";

/** The status of today's request, and the newest forecast this page has had. That one can be an earlier day's. */
export type LatestForecast = { status: Remote<Forecast>["status"]; latest: Forecast | undefined };

export function useForecast(today: SofiaDate | null): LatestForecast {
  const remote = useRemote(today === null ? null : { key: `forecast ${today}`, url, parse: parseForecast });
  const [latest, setLatest] = useState<Forecast>();
  if (remote.status === "ok" && remote.value !== latest) setLatest(remote.value);
  return { status: remote.status, latest };
}
