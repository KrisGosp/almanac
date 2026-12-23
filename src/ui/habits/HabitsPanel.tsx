import { useAlmanac } from "../useAlmanac";
import { useQuote } from "../useQuote";
import { useToday } from "../useToday";
import { HabitGrid } from "./HabitGrid";
import { habitActions } from "./habitActions";

export function HabitsPanel() {
  const data = useAlmanac();
  const today = useToday();
  const quote = useQuote(today);
  return (
    <section className="habits-panel">
      <div className="habits-panel-head">
        <h2>Habits, last four weeks</h2>
        {quote && <p className="habits-quote">{`“${quote.text}” ${quote.author}`}</p>}
      </div>
      {data.habits.length === 0 && <p className="habit-empty">No habits yet. Add one in the Habits view.</p>}
      {today !== null && data.habits.length > 0 && (
        <ul className="habits" aria-label="Habits">
          {data.habits.map((habit) => (
            <HabitGrid key={habit.id} habit={habit} today={today} onToggle={(day) => habitActions.toggle(habit.id, day)} />
          ))}
        </ul>
      )}
    </section>
  );
}
