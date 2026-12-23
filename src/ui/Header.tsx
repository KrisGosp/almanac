import { CityPicker } from "./city/CityPicker";
import type { LatestForecast } from "./useForecast";

const views = [
  { id: "plan", label: "Plan" },
  { id: "habits", label: "Habits" },
  { id: "focus", label: "Focus" },
] as const;

export type View = (typeof views)[number]["id"];

type HeaderProps = {
  view: View;
  onView: (view: View) => void;
  /** Null until the saved city is known, so another city's name never shows first. */
  cityName: string | null;
  forecast: LatestForecast;
};

function weatherText(cityName: string, { status, latest }: LatestForecast) {
  if (status === "failed" || !latest) return cityName;
  const temperature = `${cityName}, ${Math.round(latest.nowC)}°`;
  return latest.nowCondition ? `${temperature} and ${latest.nowCondition}` : temperature;
}

export function Header({ view, onView, cityName, forecast }: HeaderProps) {
  return (
    <header className="header">
      <div className="brand">Almanac</div>
      <nav aria-label="Views" className="views">
        {views.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={id === view} onClick={() => onView(id)}>
            {label}
          </button>
        ))}
      </nav>
      <CityPicker weather={cityName === null ? "" : weatherText(cityName, forecast)} />
    </header>
  );
}
