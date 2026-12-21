import { dayParts, type SofiaDate } from "../../domain/dates";

export function DayColumn({ day, isToday }: { day: SofiaDate; isToday: boolean }) {
  const { weekdayShort, date } = dayParts(day);
  return (
    <li className="day" aria-current={isToday ? "date" : undefined}>
      <h2>
        {isToday && <span className="today">Today</span>}
        {isToday && " "}
        <span className="weekday">{weekdayShort}</span> <span className="date">{date}</span>
      </h2>
    </li>
  );
}
