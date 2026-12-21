const views = [
  { id: "plan", label: "Plan" },
  { id: "habits", label: "Habits" },
  { id: "focus", label: "Focus" },
] as const;

export type View = (typeof views)[number]["id"];

export function Header({ view, onView }: { view: View; onView: (view: View) => void }) {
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
      <div className="weather">Sofia</div>
    </header>
  );
}
