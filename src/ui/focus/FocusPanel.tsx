import { useRef, type Ref } from "react";
import { flushSync } from "react-dom";
import { focusActions } from "./focusActions";
import { useTimer } from "./useTimer";
import "./focus.css";

type Timer = ReturnType<typeof useTimer>;

export function Readout({ view }: { view: Timer }) {
  return (
    <>
      <p className="focus-time" role="timer">
        {view.remainingText}
      </p>
      <div className="focus-bar" role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={view.percent}>
        <div className="focus-bar-fill" style={{ width: `${view.percent}%` }} />
      </div>
    </>
  );
}

export function StartPause({ view, ref }: { view: Timer; ref?: Ref<HTMLButtonElement> }) {
  const running = view.timer.kind === "running";
  return (
    <button ref={ref} type="button" className="focus-primary" disabled={view.timer.taskId === null} onClick={running ? focusActions.pause : focusActions.start}>
      {running ? "Pause" : "Start"}
    </button>
  );
}

export function FocusPanel({ onChooseTask }: { onChooseTask: () => void }) {
  const view = useTimer();
  const chosen = view.task !== undefined;
  const choose = useRef<HTMLButtonElement>(null);
  const finish = () => {
    flushSync(focusActions.finish);
    choose.current?.focus();
  };
  return (
    <section className="focus-panel">
      <h2>Focus</h2>
      {chosen ? <p className="focus-task">{view.task!.title}</p> : <p className="focus-task focus-none">No task chosen</p>}
      <Readout view={view} />
      <p className="focus-summary">{view.summary}</p>
      <div className="focus-buttons">
        {chosen ? (
          <>
            <StartPause view={view} />
            <button type="button" className="focus-secondary" onClick={finish}>
              Finish task
            </button>
          </>
        ) : (
          <button ref={choose} type="button" className="focus-primary" onClick={onChooseTask}>
            Choose a task
          </button>
        )}
      </div>
    </section>
  );
}
