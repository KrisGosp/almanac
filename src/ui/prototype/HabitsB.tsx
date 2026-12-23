// PROTOTYPE, throwaway. Variant B: one chart for all habits. Days in a row join into a chain you can see break.
import { useState } from "react";
import { addDays, dayParts, sofiaDate } from "../../domain/dates";
import { habitDays, streak } from "../../domain/habits";
import { habitActions } from "../habits/habitActions";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { weekdayIndex } from "./shared";
import "./habitsB.css";

export function HabitsB() {
  const { habits } = useAlmanac();
  const now = useNow();
  const [name, setName] = useState("");
  if (now === null) return <h1>Habits</h1>;
  const today = sofiaDate(now);
  const days = habitDays(today);
  const place = (day: (typeof days)[number]) => ({ "data-weekend": weekdayIndex(day) > 4, "data-monday": weekdayIndex(day) === 0, "data-today": day === today });
  return (
    <>
      <h1>Habits</h1>
      <section className="hb-chart" aria-label="Last four weeks">
        <div className="hb-line hb-head">
          <span className="hb-name">{`${dayParts(days[0]).date} ${dayParts(days[0]).month} to today`}</span>
          {days.map((day) => (
            <span key={day} className="hb-day" {...place(day)}>
              <span>{dayParts(day).weekdayShort.slice(0, 1)}</span>
              <strong>{dayParts(day).date}</strong>
            </span>
          ))}
          <span className="hb-count">Of 28</span>
        </div>
        {habits.map((habit) => {
          const done = new Set(habit.doneDays);
          const run = streak(habit, today);
          const end = done.has(today) ? today : addDays(today, -1);
          return (
            <div key={habit.id} className="hb-line" role="group" aria-label={habit.name}>
              <span className="hb-name">
                {habit.name}
                <button type="button" aria-label={`Delete ${habit.name}`} onClick={() => habitActions.remove(habit.id)}>
                  Delete
                </button>
              </span>
              {days.map((day) => {
                const { weekdayShort, date, month } = dayParts(day);
                const on = done.has(day);
                return (
                  <button
                    key={day}
                    type="button"
                    className="hb-day hb-cell"
                    {...place(day)}
                    data-from={on && !done.has(addDays(day, -1))}
                    data-to={on && !done.has(addDays(day, 1))}
                    aria-pressed={on}
                    aria-label={`${habit.name}, ${weekdayShort} ${date} ${month}`}
                    onClick={() => habitActions.toggle(habit.id, day)}
                  >
                    <span>{on && day === end && run > 1 ? run : ""}</span>
                  </button>
                );
              })}
              <span className="hb-count">{days.filter((day) => done.has(day)).length}</span>
            </div>
          );
        })}
        {habits.length > 0 && (
          <div className="hb-line hb-foot">
            <span className="hb-name">Done each day</span>
            {days.map((day) => {
              const count = habits.filter((habit) => habit.doneDays.includes(day)).length;
              return (
                <span key={day} className="hb-day" {...place(day)} title={`${count} of ${habits.length}`}>
                  <span className="hb-bar" style={{ height: `${(count / habits.length) * 100}%` }} />
                </span>
              );
            })}
            <span className="hb-count" />
          </div>
        )}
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
    </>
  );
}
