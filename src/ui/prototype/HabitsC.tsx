// PROTOTYPE, throwaway. Variant C: a day first, not a habit first. Each day is a moon that fills up as you tick.
import { useState } from "react";
import { addDays, dayParts, sofiaDate, type SofiaDate } from "../../domain/dates";
import { habitActions } from "../habits/habitActions";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { dayName, streakText, weekdayIndex } from "./shared";
import "./habitsC.css";

/** The lit part of a moon of radius 20, `lit` from 0 (new) to 1 (full). */
function litPath(lit: number): string {
  const bulge = Math.abs(2 * lit - 1) * 20;
  return `M0 -20A20 20 0 0 1 0 20A${bulge} 20 0 0 ${lit > 0.5 ? 1 : 0} 0 -20Z`;
}

export function HabitsC() {
  const { habits } = useAlmanac();
  const now = useNow();
  const [picked, setPicked] = useState<SofiaDate | null>(null);
  const [name, setName] = useState("");
  if (now === null) return <h1>Habits</h1>;
  const today = sofiaDate(now);
  const day = picked ?? today;
  const first = addDays(today, -weekdayIndex(today) - 28);
  const days = Array.from({ length: 35 }, (_, i) => addDays(first, i));
  const countOn = (at: SofiaDate) => habits.filter((habit) => habit.doneDays.includes(at)).length;
  return (
    <>
      <h1>Habits</h1>
      <div className="hc-page">
        <section className="hc-sky" aria-label="Last five weeks">
          <div className="hc-grid">
            {days.slice(0, 7).map((at) => (
              <span key={at} className="hc-weekday">
                {dayParts(at).weekdayShort}
              </span>
            ))}
            {days.map((at) => {
              const { date, month } = dayParts(at);
              const lit = habits.length === 0 ? 0 : countOn(at) / habits.length;
              if (at > today) return <span key={at} className="hc-later">{date}</span>;
              return (
                <button
                  key={at}
                  type="button"
                  aria-pressed={at === day}
                  aria-label={`${dayName(at, today)}, ${countOn(at)} of ${habits.length} done`}
                  onClick={() => setPicked(at === today ? null : at)}
                >
                  <svg viewBox="-22 -22 44 44" aria-hidden="true">
                    <circle r="20" className="hc-dark" />
                    {lit > 0 && <path d={litPath(lit)} className="hc-lit" />}
                  </svg>
                  <span>{date === 1 ? `1 ${month.slice(0, 3)}` : date}</span>
                </button>
              );
            })}
          </div>
          <p>The fuller the moon, the more habits you did that day.</p>
        </section>
        <section className="hc-day">
          <h2>{dayName(day, today)}</h2>
          <p>{habits.length === 0 ? "Add your first habit to light up today." : `${countOn(day)} of ${habits.length} done`}</p>
          <ul>
            {habits.map((habit) => (
              <li key={habit.id}>
                <label>
                  <input type="checkbox" checked={habit.doneDays.includes(day)} onChange={() => habitActions.toggle(habit.id, day)} />
                  <span>
                    <strong>{habit.name}</strong>
                    {streakText(habit, today)}
                  </span>
                </label>
                <button type="button" aria-label={`Delete ${habit.name}`} onClick={() => habitActions.remove(habit.id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              habitActions.add(name);
              setName("");
            }}
          >
            <input aria-label="Add a habit" placeholder="Add a habit" value={name} onChange={(event) => setName(event.target.value)} />
            <button type="submit">Add</button>
          </form>
        </section>
      </div>
    </>
  );
}
