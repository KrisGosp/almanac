import { useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { TaskId } from "../../domain/data";
import { focusActions } from "./focusActions";
import { Readout, StartPause } from "./FocusPanel";
import { useTimer } from "./useTimer";
import "./focus.css";

export function FocusView({ picker }: { picker: RefObject<HTMLSelectElement | null> }) {
  const view = useTimer();
  const { timer, task, choices } = view;
  const options = task !== undefined && !choices.some((entry) => entry.id === task.id) ? [task, ...choices] : choices;
  const chosen = task !== undefined;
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
      <h1>Focus</h1>
      <section className="focus-card">
        <div className="focus-pick">
          <label htmlFor="focus-task">Task</label>
          <select ref={picker} id="focus-task" value={timer.taskId ?? ""} disabled={timer.kind !== "idle"} onChange={(event) => focusActions.choose(event.target.value === "" ? null : (event.target.value as TaskId))}>
            <option value="">Choose a task</option>
            {options.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </select>
        </div>
        <Readout view={view} />
        <div className="focus-buttons">
          <StartPause ref={startPause} view={view} />
          <button type="button" className="focus-secondary" disabled={timer.kind === "idle"} onClick={reset}>
            Reset
          </button>
          <button type="button" className="focus-secondary" disabled={!chosen} onClick={finish}>
            Finish task
          </button>
        </div>
        <p className="focus-summary">{view.summary}</p>
      </section>
    </>
  );
}
