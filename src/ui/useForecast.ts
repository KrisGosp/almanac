import { useEffect, useState } from "react";
import { parseForecast, type Forecast } from "../domain/weather";
import { getJson } from "../platform/http";
import type { Remote } from "./remote";

const url =
  "https://api.open-meteo.com/v1/forecast?latitude=42.6977&longitude=23.3219&daily=weather_code,temperature_2m_max,temperature_2m_min&current=temperature_2m,weather_code&forecast_days=7&timezone=Europe/Sofia";

let request: Promise<Forecast | undefined> | undefined;

export function useForecast(): Remote<Forecast> {
  const [forecast, setForecast] = useState<Remote<Forecast>>({ status: "loading" });
  useEffect(() => {
    let mounted = true;
    request ??= getJson(url).then(parseForecast);
    void request.then((value) => {
      if (mounted) setForecast(value ? { status: "ok", value } : { status: "failed" });
    });
    return () => {
      mounted = false;
    };
  }, []);
  return forecast;
}
