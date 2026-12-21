import { dayParts, weekFrom, type SofiaDate } from "../../domain/dates";
import type { DayForecast, Forecast } from "../../domain/weather";
import { FocusPanel } from "../focus/FocusPanel";
import { HabitsPanel } from "../habits/HabitsPanel";
import type { Remote } from "../remote";
import { DayColumn } from "./DayColumn";

export function PlanView({ today, forecast }: { today: SofiaDate; forecast: Remote<Forecast> }) {
  const { weekday, date, month } = dayParts(today);
  const byDay = new Map<SofiaDate, DayForecast>(forecast.status === "ok" ? forecast.value.days.map((day) => [day.day, day]) : []);
  return (
    <>
      <div className="plan-title">
        <h1>{`Week of ${date} ${month}`}</h1>
        <p>{`${weekday} ${date} ${month}.`}</p>
      </div>
      {forecast.status === "failed" && <p role="status">Forecast unavailable</p>}
      <ol className="week" aria-label="This week">
        {weekFrom(today).map((day) => (
          <DayColumn key={day} day={day} isToday={day === today} forecast={byDay.get(day)} />
        ))}
      </ol>
      <div className="panels">
        <FocusPanel />
        <HabitsPanel />
      </div>
    </>
  );
}
