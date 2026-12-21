import { sofiaDate } from "../../domain/dates";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { HabitGrid } from "./HabitGrid";
import { habitActions } from "./habitActions";

export function HabitsPanel() {
  const data = useAlmanac();
  const now = useNow();
  const today = now === null ? null : sofiaDate(now);
  return (
    <section className="habits-panel">
      <div className="habits-panel-head">
        <h2>Habits, last four weeks</h2>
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
