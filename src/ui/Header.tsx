import type { LatestForecast } from "./useForecast";

const views = [
  { id: "plan", label: "Plan" },
  { id: "habits", label: "Habits" },
  { id: "focus", label: "Focus" },
] as const;

export type View = (typeof views)[number]["id"];

type HeaderProps = { view: View; onView: (view: View) => void; forecast: LatestForecast };

function weatherText({ status, latest }: LatestForecast) {
  if (status === "failed" || !latest) return "Sofia";
  const temperature = `Sofia, ${Math.round(latest.nowC)}°`;
  return latest.nowCondition ? `${temperature} and ${latest.nowCondition}` : temperature;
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
