import { memo, type DragEvent } from "react";
import type { TaskId, Task } from "../../domain/data";
import { dayParts, type SofiaDate } from "../../domain/dates";

const DRAG_TYPE = "text/plain";
const DRAG_PREFIX = "almanac-task:";

export const canDropTask = (event: DragEvent) => event.dataTransfer.types.includes(DRAG_TYPE);

export function droppedTaskId(event: DragEvent): TaskId | undefined {
  const text = event.dataTransfer.getData(DRAG_TYPE);
  return text.startsWith(DRAG_PREFIX) ? (text.slice(DRAG_PREFIX.length) as TaskId) : undefined;
}

export type TaskActions = {
  add: (title: string, day: SofiaDate) => void;
  toggle: (id: TaskId, today: SofiaDate) => void;
  remove: (id: TaskId) => void;
  move: (id: TaskId, day: SofiaDate, today: SofiaDate) => void;
};

export const TaskItem = memo(function TaskItem({
  task,
  shownOn,
  carried,
  today,
  week,
  actions,
}: {
  task: Task;
  shownOn: SofiaDate;
  carried: boolean;
  today: SofiaDate;
  week: readonly SofiaDate[];
  actions: TaskActions;
}) {
  return (
    <li
      className="task"
      data-done={task.done}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, `${DRAG_PREFIX}${task.id}`);
        event.dataTransfer.effectAllowed = "move";
      }}
    >
      <label className="task-title">
        <input type="checkbox" checked={task.done} onChange={() => actions.toggle(task.id, today)} />
        <span>{task.title}</span>
      </label>
      {carried && <span className="carried">Carried over</span>}
      <div className="task-tools">
        <select aria-label="Move to day" value={shownOn} onChange={(event) => actions.move(task.id, event.target.value as SofiaDate, today)}>
          {week.map((day) => {
            const { weekdayShort, date } = dayParts(day);
            return (
              <option key={day} value={day}>
                {`${weekdayShort} ${date}`}
              </option>
            );
          })}
        </select>
        <button type="button" aria-label="Delete" title="Delete" onClick={() => actions.remove(task.id)}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
          </svg>
        </button>
      </div>
    </li>
  );
});
