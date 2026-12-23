// PROTOTYPE, throwaway. Variant A: today is the page. One big tick per habit, the last seven days beside it, the three weeks before that small and pale.
import { useState } from "react";
import { addDays, dayParts, sofiaDate } from "../../domain/dates";
import { habitActions } from "../habits/habitActions";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { lastDays, streakText } from "./shared";
import "./habitsA.css";

export function HabitsA() {
  const { habits } = useAlmanac();
  const now = useNow();
  const [name, setName] = useState("");
  if (now === null) return <h1>Habits</h1>;
  const today = sofiaDate(now);
  const left = habits.filter((habit) => !habit.doneDays.includes(today)).length;
  const { weekday, date, month } = dayParts(today);
  return (
    <>
      <div className="plan-title">
        <h1>Habits</h1>
        {habits.length > 0 && <p>{left === 0 ? "All done for today." : `${left} left for ${weekday} ${date} ${month}.`}</p>}
      </div>
      <ul className="ha-list" aria-label="Habits">
        {habits.map((habit) => {
          const done = habit.doneDays.includes(today);
          return (
            <li key={habit.id} className="ha-row" data-done={done}>
              <button type="button" className="ha-tick" aria-pressed={done} aria-label={`${habit.name}, today`} onClick={() => habitActions.toggle(habit.id, today)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </button>
              <div className="ha-text">
                <h2>{habit.name}</h2>
                <p>{streakText(habit, today)}</p>
              </div>
              <div className="ha-days">
                {[1, 2, 3, 4].flatMap((week) =>
                  lastDays(addDays(today, 6 - week * 7), 7).map((day) => {
                    const parts = dayParts(day);
                    const label = `${parts.weekdayShort} ${parts.date} ${parts.month}`;
                    return (
                      <button
                        key={day}
                        type="button"
                        data-past={week > 1}
                        aria-pressed={habit.doneDays.includes(day)}
                        aria-label={`${habit.name}, ${label}`}
                        title={label}
                        onClick={() => habitActions.toggle(habit.id, day)}
                      >
                        {week === 1 && parts.weekdayShort.slice(0, 2)}
                      </button>
                    );
                  }),
                )}
              </div>
              <button type="button" className="ha-delete" aria-label={`Delete ${habit.name}`} onClick={() => habitActions.remove(habit.id)}>
                Delete
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="ha-add"
        onSubmit={(event) => {
          event.preventDefault();
          habitActions.add(name);
          setName("");
        }}
      >
        <input aria-label="Add a habit" placeholder={habits.length === 0 ? "What do you want to do every day?" : "Add a habit"} value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit">Add</button>
      </form>
    </>
  );
}
