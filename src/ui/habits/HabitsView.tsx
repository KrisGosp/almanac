import { useState } from "react";
import { sofiaDate } from "../../domain/dates";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { HabitGrid } from "./HabitGrid";
import { habitActions } from "./habitActions";

export function HabitsView() {
  const data = useAlmanac();
  const now = useNow();
  const today = now === null ? null : sofiaDate(now);
  const [name, setName] = useState("");
  return (
    <>
      <h1>Habits</h1>
      <form
        className="habit-add"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() === "") return;
          habitActions.add(name);
          setName("");
        }}
      >
        <input type="text" aria-label="Add a habit" placeholder="Add a habit" value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit">Add</button>
      </form>
      {data.habits.length === 0 && <p className="habit-empty">No habits yet.</p>}
      {today !== null && data.habits.length > 0 && (
        <ul className="habits" aria-label="Habits">
          {data.habits.map((habit) => (
            <HabitGrid key={habit.id} habit={habit} today={today} onToggle={(day) => habitActions.toggle(habit.id, day)} onDelete={() => habitActions.remove(habit.id)} />
          ))}
        </ul>
      )}
    </>
  );
}
