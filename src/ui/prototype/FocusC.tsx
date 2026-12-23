// PROTOTYPE, throwaway. Variant C: today is the sun's path. Sessions are the lit stretches of it, the clock sits under the arc.
import { useState } from "react";
import type { TaskId } from "../../domain/data";
import { dayParts, type SofiaDate } from "../../domain/dates";
import { focusActions } from "../focus/focusActions";
import { clockText, dayName, durationText, lastDays, total, useFocus, type Entry } from "./shared";
import "./focusC.css";

type PathProps = { width: number; height: number; stroke: number; from: number; to: number; entries: readonly Entry[]; live?: { startMin: number; endMin: number } | null; nowMin?: number; className?: string };

function SunPath({ width, height, stroke, from, to, entries, live, nowMin, className }: PathProps) {
  const pad = stroke + 4;
  const rx = width / 2 - pad;
  const ry = height - pad * 2;
  const point = (minutes: number) => {
    const angle = Math.PI * (1 - Math.min(1, Math.max(0, (minutes - from) / (to - from))));
    return [width / 2 + rx * Math.cos(angle), height - pad - ry * Math.sin(angle)].map((value) => value.toFixed(1)).join(" ");
  };
  const arc = (start: number, end: number) => `M${point(start)}A${rx} ${ry} 0 0 1 ${point(end)}`;
  const [sunX, sunY] = nowMin === undefined ? ["0", "0"] : point(nowMin).split(" ");
  return (
    <svg className={`fc-path ${className ?? ""}`} viewBox={`0 0 ${width} ${height}`} strokeWidth={stroke} aria-hidden="true">
      <path className="fc-track" d={arc(from, to)} />
      {entries.map((entry) => (
        <path key={entry.key} className="fc-done" data-fresh={entry.fresh} d={arc(entry.startMin, entry.endMin)}>
          <title>{`${entry.title}, ${entry.minutes} min`}</title>
        </path>
      ))}
      {live && <path className="fc-live" d={arc(live.startMin, live.endMin)} />}
      {nowMin !== undefined && <circle className="fc-sun" cx={sunX} cy={sunY} r={stroke * 0.85} />}
    </svg>
  );
}

export function FocusC() {
  const focus = useFocus();
  const [picked, setPicked] = useState<SofiaDate | null>(null);
  if (!focus) return <h1>Focus</h1>;
  const { task, today, idle, running, live, nowMin, entries } = focus;
  const day = picked ?? today;
  const on = (at: SofiaDate) => entries.filter((entry) => entry.day === at);
  const days = lastDays(today, 7);
  const shown = entries.filter((entry) => entry.day >= days[0]);
  const from = Math.min(7 * 60, nowMin, ...shown.map((entry) => entry.startMin));
  const to = Math.max(20 * 60, nowMin, ...shown.map((entry) => entry.endMin));
  const big = { from, to, entries: on(today), live, nowMin };
  return (
    <>
      <h1>Focus</h1>
      <section className="fc-sky">
        <SunPath {...big} width={1000} height={430} stroke={24} className="fc-wide" />
        <SunPath {...big} width={350} height={330} stroke={16} className="fc-tall" />
        <div className="fc-ends" aria-hidden="true">
          <span>{`${Math.floor(from / 60)}:00`}</span>
          <span>{`${Math.ceil(to / 60)}:00`}</span>
        </div>
        <div className="fc-middle">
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
            <p className="fc-task">{task?.title}</p>
          )}
          <p className="fc-time" role="timer">
            {focus.remainingText}
          </p>
          <div className="fc-buttons">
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
        </div>
      </section>
      <section className="fc-days" aria-label="Last seven days">
        {days.map((at) => (
          <button key={at} type="button" aria-pressed={at === day} aria-label={`${dayName(at, today)}, ${durationText(total(on(at)))}`} onClick={() => setPicked(at === today ? null : at)}>
            <SunPath from={from} to={to} entries={on(at)} width={130} height={70} stroke={9} />
            <strong>{total(on(at)) === 0 ? "None" : durationText(total(on(at)))}</strong>
            <span>{at === today ? "Today" : `${dayParts(at).weekdayShort} ${dayParts(at).date}`}</span>
          </button>
        ))}
      </section>
      <section className="fc-list">
        <h2>{dayName(day, today)}</h2>
        {on(day).length === 0 ? (
          <p>{day === today ? "Finish a session and it lights up its part of the path." : "No sessions this day."}</p>
        ) : (
          <ol>
            {on(day).map((entry) => (
              <li key={entry.key} data-fresh={entry.fresh}>
                <span>{clockText(entry.endedAtMs - entry.minutes * 60_000)}</span>
                <strong>{entry.title}</strong>
                <span>{`${entry.minutes} min`}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
