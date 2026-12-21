import { useMemo } from "react";
import { dayParts, weekFrom, type SofiaDate } from "../../domain/dates";
import { columnTasks } from "../../domain/tasks";
import { holidayNames } from "../../domain/holidays";
import type { DayForecast, Forecast } from "../../domain/weather";
import { FocusPanel } from "../focus/FocusPanel";
import { HabitsPanel } from "../habits/HabitsPanel";
import type { Remote } from "../remote";
import { useAlmanac, actions } from "../useAlmanac";
import { useHolidays } from "../useHolidays";
import { DayColumn } from "./DayColumn";

export function PlanView({ today, forecast, onChooseTask }: { today: SofiaDate; forecast: Remote<Forecast>; onChooseTask: () => void }) {
  const { weekday, date, month } = dayParts(today);
  const week = useMemo(() => weekFrom(today), [today]);
  const holidays = useHolidays(week);
  const data = useAlmanac();
  const byDay = new Map<SofiaDate, DayForecast>(forecast.status === "ok" ? forecast.value.days.map((day) => [day.day, day]) : []);
  return (
    <>
      <div className="plan-title">
        <h1>{`Week of ${date} ${month}`}</h1>
        <p>{`${weekday} ${date} ${month}.`}</p>
      </div>
      {forecast.status === "failed" && <p role="status">Forecast unavailable</p>}
      <ol className="week" aria-label="This week">
        {week.map((day) => (
          <DayColumn
            key={day}
            day={day}
            today={today}
            week={week}
            forecast={byDay.get(day)}
            holidays={holidayNames(holidays, day)}
            tasks={columnTasks(data, day, today)}
            actions={actions}
          />
        ))}
      </ol>
      <div className="panels">
        <FocusPanel onChooseTask={onChooseTask} />
        <HabitsPanel />
      </div>
    </>
  );
}
