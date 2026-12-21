import type { TaskId } from "../../domain/data";
import { focusActions } from "./focusActions";
import { Readout, StartPause } from "./FocusPanel";
import { useTimer } from "./useTimer";
import "./focus.css";

export function FocusView() {
  const view = useTimer();
  const { timer, task, choices } = view;
  const options = task !== undefined && !choices.some((entry) => entry.id === task.id) ? [task, ...choices] : choices;
  const chosen = task !== undefined;
  return (
    <>
      <h1>Focus</h1>
      <section className="focus-card">
        <div className="focus-pick">
          <label htmlFor="focus-task">Task</label>
          <select id="focus-task" value={timer.taskId ?? ""} disabled={timer.kind !== "idle"} onChange={(event) => focusActions.choose(event.target.value === "" ? null : (event.target.value as TaskId))}>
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
          <StartPause view={view} />
          <button type="button" className="focus-secondary" disabled={timer.kind === "idle"} onClick={focusActions.reset}>
            Reset
          </button>
          <button type="button" className="focus-secondary" disabled={!chosen} onClick={focusActions.finish}>
            Finish task
          </button>
        </div>
        <p className="focus-summary">{view.summary}</p>
      </section>
    </>
  );
}
