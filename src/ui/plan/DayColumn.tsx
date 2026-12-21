import type { ReactNode } from "react";
import { dayParts, type SofiaDate } from "../../domain/dates";
import type { Condition, DayForecast } from "../../domain/weather";

const icons: Record<Condition, ReactNode> = {
  clear: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
  cloudy: <path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5 4.8 4.8 0 0 1 17 18z" />,
  rain: <path d="M7 14a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 4.5 4.8 4.8 0 0 1 17 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3" />,
  snow: <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />,
};

const words: Record<Condition, string> = { clear: "Clear", cloudy: "Cloudy", rain: "Rain", snow: "Snow" };

export function DayColumn({ day, isToday, forecast, holidays }: { day: SofiaDate; isToday: boolean; forecast: DayForecast | undefined; holidays: readonly string[] }) {
  const { weekdayShort, date } = dayParts(day);
  return (
    <li className="day" aria-current={isToday ? "date" : undefined} data-condition={forecast?.condition}>
      <h2>
        {isToday && <span className="today">Today</span>}
        {isToday && " "}
        <span className="weekday">{weekdayShort}</span> <span className="date">{date}</span>
      </h2>
      {holidays.map((name) => (
        <span className="holiday" key={name}>
          {name}
        </span>
      ))}
      {forecast && (
        <p className="forecast">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {icons[forecast.condition]}
          </svg>
          <span>{`${words[forecast.condition]}, ${Math.round(forecast.minC)}° to ${Math.round(forecast.maxC)}°`}</span>
        </p>
      )}
    </li>
  );
}
