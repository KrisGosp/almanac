// PROTOTYPE, throwaway. Variant B: a map of the week, under big totals for today and the week. Every session is a block where it happened; the timer is a side dock.
import type { TaskId } from "../../domain/data";
import { dayParts } from "../../domain/dates";
import { focusActions } from "../focus/focusActions";
import { clockText, dayName, durationText, lastDays, total, useFocus } from "./shared";
import "./focusB.css";

/** Breaks only between the hours and the minutes. */
const lengthText = (minutes: number) => durationText(minutes).replace(/(\d+) (h|min)/g, "$1\u00a0$2");

export function FocusB() {
  const focus = useFocus();
  if (!focus) return <h1>Focus</h1>;
  const { task, today, idle, running, live, nowMin } = focus;
  const days = lastDays(today, 7);
  const entries = focus.entries.filter((entry) => entry.day >= days[0]);
  const from = Math.floor(Math.min(8 * 60, nowMin - 30, ...entries.map((entry) => entry.startMin)) / 60);
  const to = Math.ceil(Math.max(18 * 60, nowMin + 30, ...entries.map((entry) => entry.endMin)) / 60);
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const top = (minutes: number) => ((minutes / 60 - from) / (to - from)) * 100;
  const box = (start: number, end: number) => ({ top: `${top(start)}%`, height: `${top(end) - top(start)}%` });
  const byTask = Object.entries(Object.groupBy(entries, (entry) => entry.title))
    .map(([title, list]) => ({ title, minutes: total(list!), count: list!.length }))
    .sort((a, b) => b.minutes - a.minutes);
  return (
    <>
      <div className="plan-title">
        <h1>Focus</h1>
        <dl className="fb-totals">
          <div data-fresh={entries.some((entry) => entry.fresh)}>
            <dt>Today</dt>
            <dd>{lengthText(total(entries.filter((entry) => entry.day === today)))}</dd>
          </div>
          <div>
            <dt>Last seven days</dt>
            <dd>{lengthText(total(entries))}</dd>
          </div>
        </dl>
      </div>
      <div className="fb-page">
        <section className="fb-dock">
          <p className="fb-time" role="timer">
            {focus.remainingText}
          </p>
          {idle ? (
            <select aria-label="Task" value={focus.timer.taskId ?? ""} onChange={(event) => focusActions.choose((event.target.value || null) as TaskId | null)}>
              <option value="">Choose a task</option>
              {focus.choices.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.title}
                </option>
              ))}
            </select>
          ) : (
            <p className="fb-task">{task?.title}</p>
          )}
          <button type="button" className="fb-main" disabled={!task} onClick={running ? focusActions.pause : focusActions.start}>
            {running ? "Pause" : idle ? "Start" : "Continue"}
          </button>
          <div className="fb-small">
            <button type="button" disabled={idle} onClick={focusActions.reset}>
              Reset
            </button>
            <button type="button" disabled={!task} onClick={focusActions.finish}>
              Finish task
            </button>
          </div>
          <h2>Where the time went</h2>
          {byTask.length === 0 && <p>Your finished sessions will show here by task.</p>}
          <ol>
            {byTask.map(({ title, minutes }) => (
              <li key={title}>
                <span>{title}</span>
                <strong>{durationText(minutes)}</strong>
                <span className="fb-share" style={{ width: `${(minutes / byTask[0].minutes) * 100}%` }} />
              </li>
            ))}
          </ol>
        </section>
        <section className="fb-map" aria-label="Sessions in the last seven days">
          <div className="fb-hours" aria-hidden="true">
            {hours.map((hour) => (
              <span key={hour} style={{ top: `${top(hour * 60)}%` }}>
                {hour}
              </span>
            ))}
          </div>
          {days.map((day) => {
            const own = entries.filter((entry) => entry.day === day);
            const { weekdayShort, date } = dayParts(day);
            return (
              <div key={day} className="fb-day" data-today={day === today}>
                <h2 aria-label={dayName(day, today)}>
                  <span>{weekdayShort}</span>
                  {date}
                </h2>
                <p data-none={own.length === 0}>{own.length === 0 ? "None" : lengthText(total(own))}</p>
                <ul style={{ backgroundSize: `100% ${100 / (to - from)}%` }}>
                  {own.map((entry) => (
                    <li key={entry.key} data-fresh={entry.fresh} style={box(entry.startMin, entry.endMin)} title={`${entry.title}, ${clockText(entry.endedAtMs - entry.minutes * 60_000)}, ${entry.minutes} min`}>
                      {entry.minutes >= 18 && <span>{entry.title}</span>}
                    </li>
                  ))}
                  {day === today && live && <li className="fb-live" style={box(live.startMin, live.endMin)} />}
                  {day === today && <li className="fb-now" aria-hidden="true" style={{ top: `${top(nowMin)}%` }} />}
                </ul>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
