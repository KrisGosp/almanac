import { dayParts, weekFrom, type SofiaDate } from "../../domain/dates";
import { FocusPanel } from "../focus/FocusPanel";
import { HabitsPanel } from "../habits/HabitsPanel";
import { DayColumn } from "./DayColumn";

export function PlanView({ today }: { today: SofiaDate }) {
  const { weekday, date, month } = dayParts(today);
  return (
    <>
      <div className="plan-title">
        <h1>{`Week of ${date} ${month}`}</h1>
        <p>{`${weekday} ${date} ${month}.`}</p>
      </div>
      <ol className="week" aria-label="This week">
        {weekFrom(today).map((day) => (
          <DayColumn key={day} day={day} isToday={day === today} />
        ))}
      </ol>
      <div className="panels">
        <FocusPanel />
        <HabitsPanel />
      </div>
    </>
  );
}
