import { useMemo } from "react";
import { dayParts, weekFrom, type Day } from "../../domain/dates";
import { columnTasks } from "../../domain/tasks";
import { holidayNames } from "../../domain/holidays";
import type { DayForecast } from "../../domain/weather";
import { FocusPanel } from "../focus/FocusPanel";
import { HabitsPanel } from "../habits/HabitsPanel";
import { useAlmanac, actions } from "../useAlmanac";
import type { LatestForecast } from "../useForecast";
import { useHolidays } from "../useHolidays";
import { DayColumn } from "./DayColumn";

export function PlanView({ today, forecast, onChooseTask }: { today: Day; forecast: LatestForecast; onChooseTask: () => void }) {
  const { weekday, date, month } = dayParts(today);
  const week = useMemo(() => weekFrom(today), [today]);
  const data = useAlmanac();
  const { holidays, isCovered } = useHolidays(data.city.countryCode, week);
  const byDay = new Map<Day, DayForecast>(forecast.latest?.days.map((day) => [day.day, day]));
  return (
    <>
      <div className="plan-title">
        <h1>{`Week of ${date} ${month}`}</h1>
        <p>{`${weekday} ${date} ${month}.`}</p>
      </div>
      {forecast.status === "failed" && <p role="status">Forecast unavailable</p>}
      {!isCovered && <p role="status">{`No holiday data for ${data.city.country}`}</p>}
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
