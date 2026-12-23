import type { Habit } from "../../domain/data";
import { dayParts, type SofiaDate } from "../../domain/dates";
import { habitStanding, weeksBefore } from "../../domain/habits";
import { habitActions } from "./habitActions";
import "./habits.css";

export function HabitRow({ habit, today }: { habit: Habit; today: SofiaDate }) {
  const done = new Set(habit.doneDays);
  return (
    <li className="habit-row" data-done={done.has(today)}>
      <button type="button" className="habit-tick" aria-pressed={done.has(today)} aria-label={`${habit.name}, today`} onClick={() => habitActions.toggle(habit.id, today)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </button>
      <div className="habit-text">
        <h2>{habit.name}</h2>
        <p>{habitStanding(habit, today)}</p>
      </div>
      <div className="habit-days">
        {weeksBefore(today).flatMap((week, weeksAgo) =>
          week.map((day) => {
            const { weekdayShort, date, month } = dayParts(day);
            const label = `${weekdayShort} ${date} ${month}`;
            return (
              <button
                key={day}
                type="button"
                className="habit-day"
                data-past={weeksAgo > 0}
                aria-pressed={done.has(day)}
                aria-label={`${habit.name}, ${label}`}
                title={label}
                onClick={() => habitActions.toggle(habit.id, day)}
              >
                {weeksAgo === 0 && weekdayShort.slice(0, 2)}
              </button>
            );
          }),
        )}
      </div>
      <button type="button" className="habit-delete" aria-label={`Delete ${habit.name}`} onClick={() => habitActions.remove(habit.id)}>
        Delete
      </button>
    </li>
  );
}
