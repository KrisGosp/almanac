import { useState } from "react";
import { dayParts, sofiaDate } from "../../domain/dates";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { HabitRow } from "./HabitRow";
import { habitActions } from "./habitActions";
import "./habits.css";

export function HabitsView() {
  const { habits } = useAlmanac();
  const now = useNow();
  const [name, setName] = useState("");
  if (now === null) return <h1>Habits</h1>;
  const today = sofiaDate(now);
  const { weekday, date, month } = dayParts(today);
  const left = habits.filter((habit) => !habit.doneDays.includes(today)).length;
  return (
    <>
      <div className="plan-title">
        <h1>Habits</h1>
        {habits.length > 0 && <p>{left === 0 ? "All done for today." : `${left} left for ${weekday} ${date} ${month}.`}</p>}
      </div>
      {habits.length > 0 && (
        <ul className="habit-rows" aria-label="Habits">
          {habits.map((habit) => (
            <HabitRow key={habit.id} habit={habit} today={today} />
          ))}
        </ul>
      )}
      <form
        className="habit-add"
        onSubmit={(event) => {
          event.preventDefault();
          habitActions.add(name);
          setName("");
        }}
      >
        <input type="text" aria-label="Add a habit" placeholder={habits.length === 0 ? "What do you want to do every day?" : "Add a habit"} value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit">Add</button>
      </form>
    </>
  );
}
