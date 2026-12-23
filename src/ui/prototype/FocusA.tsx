// PROTOTYPE, throwaway. Variant A: start a task in one click; what you finished is a log right under the clock.
import { focusActions } from "../focus/focusActions";
import { dayName, clockText, durationText, lastDays, startTask, total, useFocus } from "./shared";
import "./focusA.css";

export function FocusA() {
  const focus = useFocus();
  if (!focus) return <h1>Focus</h1>;
  const { task, today, entries, idle, running, choices } = focus;
  const todays = entries.filter((entry) => entry.day === today).reverse();
  const week = lastDays(today, 7).map((day) => ({ day, minutes: total(entries.filter((entry) => entry.day === day)) }));
  const most = Math.max(60, ...week.map(({ minutes }) => minutes));
  return (
    <>
      <h1>Focus</h1>
      <div className="fa-top">
        <section className="fa-clock" data-running={running}>
          <div className="fa-fill" style={{ width: `${focus.percent}%` }} />
          <p className="fa-task">{task ? task.title : "Pick a task to start"}</p>
          <p className="fa-time" role="timer">
            {focus.remainingText}
          </p>
          <div className="fa-buttons">
            <button type="button" disabled={!task} onClick={running ? focusActions.pause : focusActions.start}>
              {running ? "Pause" : idle ? "Start" : "Continue"}
            </button>
            {!idle && (
              <button type="button" onClick={focusActions.reset}>
                Reset
              </button>
            )}
            {task && (
              <button type="button" onClick={focusActions.finish}>
                Finish task
              </button>
            )}
          </div>
        </section>
        <section className="fa-next">
          <h2>{idle ? "Start a task" : "Up next"}</h2>
          {choices.length === 0 && <p>No open tasks this week. Add one in Plan.</p>}
          <ul>
            {choices
              .filter((entry) => idle || entry.id !== task?.id)
              .map((entry) => (
                <li key={entry.id}>
                  <button type="button" disabled={!idle} onClick={() => startTask(entry.id)}>
                    {entry.title}
                    {idle && <span>Start</span>}
                  </button>
                </li>
              ))}
          </ul>
        </section>
      </div>
      <section className="fa-log">
        <div className="fa-total">
          <h2>Today</h2>
          <p>{durationText(total(todays))}</p>
          <p>{todays.length === 0 ? "Finished sessions show up here." : `${todays.length} ${todays.length === 1 ? "session" : "sessions"}`}</p>
        </div>
        <ol>
          {todays.map((entry) => (
            <li key={entry.key} data-fresh={entry.fresh}>
              <span className="fa-when">{`${clockText(entry.endedAtMs - entry.minutes * 60_000)} to ${clockText(entry.endedAtMs)}`}</span>
              <strong>{entry.title}</strong>
              <span className="fa-length" style={{ width: `${(entry.minutes / 25) * 100}%` }} />
              <span className="fa-min">{`${entry.minutes} min`}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="fa-week" aria-label="Last seven days">
        {week.map(({ day, minutes }) => (
          <div key={day}>
            <span className="fa-bar">
              <span data-today={day === today} style={{ height: `${(minutes / most) * 100}%` }} />
            </span>
            <strong>{minutes === 0 ? "None" : durationText(minutes)}</strong>
            <span>{dayName(day, today).split(" ")[0]}</span>
          </div>
        ))}
      </section>
    </>
  );
}
