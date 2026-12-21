import type { Forecast } from "../domain/weather";
import type { Remote } from "./remote";

const views = [
  { id: "plan", label: "Plan" },
  { id: "habits", label: "Habits" },
  { id: "focus", label: "Focus" },
] as const;

export type View = (typeof views)[number]["id"];

type HeaderProps = { view: View; onView: (view: View) => void; forecast: Remote<Forecast> };

export function Header({ view, onView, forecast }: HeaderProps) {
  const weather = forecast.status === "ok" ? `Sofia, ${Math.round(forecast.value.nowC)}° and ${forecast.value.nowCondition}` : "Sofia";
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
      <div className="weather">{weather}</div>
    </header>
  );
}
