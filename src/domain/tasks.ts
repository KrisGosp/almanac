import type { SofiaDate } from "./dates";
import type { AlmanacData, Task, TaskId } from "./data";

export type ColumnTask = { task: Task; carried: boolean };

const isCarried = (task: Task, today: SofiaDate) => task.day < today && !task.done;
const hasTask = (data: AlmanacData, id: TaskId) => data.tasks.some((task) => task.id === id);

function withTasks(data: AlmanacData, tasks: readonly Task[]): AlmanacData {
  return { ...data, tasks };
}

export function addTask(data: AlmanacData, title: string, day: SofiaDate, id: TaskId): AlmanacData {
  const trimmed = title.trim();
  if (trimmed === "") return data;
  return withTasks(data, [...data.tasks, { id, title: trimmed, day, done: false }]);
}

export function toggleTask(data: AlmanacData, id: TaskId, today: SofiaDate): AlmanacData {
  if (!hasTask(data, id)) return data;
  return withTasks(
    data,
    data.tasks.map((task) => {
      if (task.id !== id) return task;
      if (task.done) return { ...task, done: false };
      return { ...task, done: true, day: task.day < today ? today : task.day };
    }),
  );
}

export function removeTask(data: AlmanacData, id: TaskId): AlmanacData {
  if (!hasTask(data, id)) return data;
  return withTasks(
    data,
    data.tasks.filter((task) => task.id !== id),
  );
}

export function moveTask(data: AlmanacData, id: TaskId, day: SofiaDate, today: SofiaDate): AlmanacData {
  const moved = data.tasks.find((task) => task.id === id);
  if (!moved || (isCarried(moved, today) ? today : moved.day) === day) return data;
  return withTasks(
    data,
    data.tasks.map((task) => (task === moved ? { ...task, day } : task)),
  );
}

export function columnTasks(data: AlmanacData, day: SofiaDate, today: SofiaDate): readonly ColumnTask[] {
  const carried: ColumnTask[] = [];
  const own: ColumnTask[] = [];
  for (const task of data.tasks) {
    if (task.day === day) own.push({ task, carried: false });
    else if (day === today && isCarried(task, today)) carried.push({ task, carried: true });
  }
  return day < today ? [] : [...carried, ...own];
}
