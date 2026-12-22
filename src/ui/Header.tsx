import type { Forecast } from "../domain/weather";
import type { Remote } from "./remote";

const views = [
  { id: "plan", label: "Plan" },
  { id: "habits", label: "Habits" },
  { id: "focus", label: "Focus" },
] as const;

export type View = (typeof views)[number]["id"];

type HeaderProps = { view: View; onView: (view: View) => void; forecast: Remote<Forecast> };

function weatherText(forecast: Remote<Forecast>) {
  if (forecast.status !== "ok") return "Sofia";
  const { nowC, nowCondition } = forecast.value;
  const temperature = `Sofia, ${Math.round(nowC)}°`;
  return nowCondition ? `${temperature} and ${nowCondition}` : temperature;
}

export function Header({ view, onView, forecast }: HeaderProps) {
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
      <div className="weather">{weatherText(forecast)}</div>
    </header>
  );
}
