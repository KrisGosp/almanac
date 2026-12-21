import { memo } from "react";
import type { TaskId, Task } from "../../domain/data";
import { dayParts, type SofiaDate } from "../../domain/dates";

export const TASK_DRAG_TYPE = "application/x-almanac-task";

export type TaskActions = {
  add: (title: string, day: SofiaDate) => void;
  toggle: (id: TaskId, today: SofiaDate) => void;
  remove: (id: TaskId) => void;
  move: (id: TaskId, day: SofiaDate) => void;
};

export const TaskItem = memo(function TaskItem({ task, shownOn, carried, today, week, actions }: { task: Task; shownOn: SofiaDate; carried: boolean; today: SofiaDate; week: readonly SofiaDate[]; actions: TaskActions }) {
  return (
    <li
      className="task"
      data-done={task.done}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(TASK_DRAG_TYPE, task.id);
        event.dataTransfer.effectAllowed = "move";
      }}
    >
      <label className="task-title">
        <input type="checkbox" checked={task.done} onChange={() => actions.toggle(task.id, today)} />
        <span>{task.title}</span>
      </label>
      {carried && <span className="carried">Carried over</span>}
      <div className="task-tools">
        <select aria-label="Move to day" value={shownOn} onChange={(event) => actions.move(task.id, event.target.value as SofiaDate)}>
          {week.map((day) => {
            const { weekdayShort, date } = dayParts(day);
            return (
              <option key={day} value={day}>
                {`${weekdayShort} ${date}`}
              </option>
            );
          })}
        </select>
        <button type="button" onClick={() => actions.remove(task.id)}>
          Delete
        </button>
      </div>
    </li>
  );
});
