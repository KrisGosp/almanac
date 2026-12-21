import type { Habit } from "../../domain/data";
import { dayParts, type SofiaDate } from "../../domain/dates";
import { habitDays, streak } from "../../domain/habits";
import "./habits.css";

type HabitGridProps = {
  habit: Habit;
  today: SofiaDate;
  onToggle: (day: SofiaDate) => void;
  onDelete?: () => void;
};

export function HabitGrid({ habit, today, onToggle, onDelete }: HabitGridProps) {
  const done = new Set(habit.doneDays);
  return (
    <li className="habit">
      <div className="habit-head">
        <span className="habit-name">{habit.name}</span>
        <span className="habit-streak">{`${streak(habit, today)} day streak`}</span>
        {onDelete && (
          <button type="button" className="habit-delete" aria-label={`Delete ${habit.name}`} onClick={onDelete}>
            Delete
          </button>
        )}
      </div>
      <div className="habit-cells">
        {habitDays(today).map((day) => {
          const { weekdayShort, date, month } = dayParts(day);
          return (
            <button
              key={day}
              type="button"
              className="habit-cell"
              data-today={day === today}
              aria-pressed={done.has(day)}
              aria-label={`${habit.name}, ${weekdayShort} ${date} ${month}`}
              onClick={() => onToggle(day)}
            />
          );
        })}
      </div>
    </li>
  );
}
