import { useMemo, useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { TaskId } from "../../domain/data";
import { dayIn } from "../../domain/dates";
import { durationText, focusWeek, isFresh, liveSpan } from "../../domain/focusWeek";
import { useAlmanac } from "../useAlmanac";
import { useNow } from "../useNow";
import { focusActions } from "./focusActions";
import { FocusMap } from "./FocusMap";
import { StartPause } from "./FocusPanel";
import { useTimer } from "./useTimer";
import "./focus.css";

type Picker = RefObject<HTMLSelectElement | null>;

export function FocusView({ picker }: { picker: Picker }) {
  const now = useNow(1000);
  return now === null ? <h1>Focus</h1> : <FocusPage picker={picker} now={now} />;
}

function FocusPage({ picker, now }: { picker: Picker; now: number }) {
  const data = useAlmanac();
  const view = useTimer();
  const { timer, task, choices } = view;
  const { timeZone } = data.city;
  const today = dayIn(timeZone, now);
  const { days, minutes, tasks } = useMemo(() => focusWeek(data, today), [data, today]);
  const todays = days[days.length - 1];
  const idle = timer.kind === "idle";
  const options = task !== undefined && !choices.some((entry) => entry.id === task.id) ? [task, ...choices] : choices;
  const startPause = useRef<HTMLButtonElement>(null);
  const reset = () => {
    flushSync(focusActions.reset);
    (startPause.current?.disabled ? picker : startPause).current?.focus();
  };
  const finish = () => {
    flushSync(focusActions.finish);
    picker.current?.focus();
  };
  return (
    <>
      <div className="plan-title">
        <h1>Focus</h1>
        <dl className="focus-totals">
          <div data-fresh={todays.blocks.some((block) => isFresh(block, now))}>
            <dt>Today</dt>
            <dd>{durationText(todays.minutes)}</dd>
          </div>
          <div>
            <dt>Last seven days</dt>
            <dd>{durationText(minutes)}</dd>
          </div>
        </dl>
      </div>
      <div className="focus-page">
        <section className="focus-dock" aria-label="Timer">
          <p className="focus-time" role="timer">
            {view.remainingText}
          </p>
          {idle ? (
            <select ref={picker} aria-label="Task" value={timer.task?.id ?? ""} onChange={(event) => focusActions.choose(event.target.value === "" ? null : (event.target.value as TaskId))}>
              <option value="">Choose a task</option>
              {options.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.title}
                </option>
              ))}
            </select>
          ) : (
            <p className="focus-task">{task?.title}</p>
          )}
          <StartPause ref={startPause} view={view} />
          <div className="focus-buttons">
            <button type="button" className="focus-secondary" disabled={idle} onClick={reset}>
              Reset
            </button>
            <button type="button" className="focus-secondary" disabled={task === undefined} onClick={finish}>
              Finish task
            </button>
          </div>
        </section>
        <FocusMap days={days} now={now} live={liveSpan(timer, now, timeZone)} timeZone={timeZone} task={task} />
        <section className="focus-tasks">
          <h2>Where the time went</h2>
          {tasks.length === 0 && <p>Your finished sessions will show here by task.</p>}
          <ol>
            {tasks.map((entry) => (
              <li key={entry.title}>
                <span>{entry.title}</span>
                <strong>{durationText(entry.minutes)}</strong>
                <span className="focus-share" style={{ width: `${(entry.minutes / tasks[0].minutes) * 100}%` }} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
