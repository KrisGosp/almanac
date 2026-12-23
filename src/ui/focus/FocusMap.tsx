import type { Task } from "../../domain/data";
import { clockIn, dayParts, minuteIn } from "../../domain/dates";
import { durationText, isFresh, mapHours, type FocusDay, type Span } from "../../domain/focusWeek";
import "./focus.css";

type FocusMapProps = { days: readonly FocusDay[]; now: number; live: Span | null; timeZone: string; task: Task | undefined };

export function FocusMap({ days, now, live, timeZone, task }: FocusMapProps) {
  const nowMin = minuteIn(timeZone, now);
  const { from, to } = mapHours(days, nowMin);
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const percent = (minutes: number) => (minutes / 60 / (to - from)) * 100;
  const top = (minute: number) => `${percent(minute - from * 60)}%`;
  const place = ({ startMin, endMin }: Span) => ({ top: top(startMin), height: `${percent(endMin - startMin)}%` });
  return (
    <section className="focus-map" aria-label="Sessions in the last seven days">
      <div className="focus-hours" aria-hidden="true">
        {hours.map((hour) => (
          <span key={hour} style={{ top: top(hour * 60) }}>
            {hour}
          </span>
        ))}
      </div>
      {days.map(({ day, minutes, blocks }, index) => {
        const { weekday, weekdayShort, date, month } = dayParts(day);
        const isToday = index === days.length - 1;
        return (
          <div key={day} className="focus-day" aria-current={isToday ? "date" : undefined}>
            <h2 aria-label={`${weekday} ${date} ${month}`}>
              <span>{weekdayShort}</span>
              {date}
            </h2>
            <p data-none={blocks.length === 0}>{blocks.length === 0 ? "None" : durationText(minutes)}</p>
            <div className="focus-track" style={{ backgroundSize: `100% ${percent(60)}%` }}>
              <ul aria-label={`Sessions, ${weekday} ${date} ${month}`}>
                {blocks.map((block) => {
                  const text = `${block.title}, ${clockIn(timeZone, block.endedAtMs - block.minutes * 60_000)}, ${durationText(block.minutes)}`;
                  return (
                    <li key={`${block.endedAtMs}-${block.task.id}`} className="focus-block" data-fresh={isFresh(block, now)} style={place(block)} title={text}>
                      <span className="focus-block-title" aria-hidden="true">
                        {block.title}
                      </span>
                      <span className="focus-block-text">{text}</span>
                    </li>
                  );
                })}
                {isToday && live && (
                  <li className="focus-block focus-live" style={place(live)}>
                    <span className="focus-block-text">{`${task?.title}, not finished yet`}</span>
                  </li>
                )}
              </ul>
              {isToday && <div className="focus-now" aria-hidden="true" style={{ top: top(nowMin) }} />}
            </div>
          </div>
        );
      })}
    </section>
  );
}
