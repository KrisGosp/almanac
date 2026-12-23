import { emptyData, isObj, parseData, type AlmanacData, type Obj } from "./data";

const each = (value: unknown, change: (entry: Obj) => Obj) => (Array.isArray(value) ? value.map((entry) => (isObj(entry) ? change(entry) : entry)) : value);

const withRef = ({ taskId, ...rest }: Obj): Obj => ({ ...rest, task: taskId === null ? null : { kind: "task", id: taskId } });

/** The MVP's saved text in today's format, or undefined when the text is not valid MVP data. No clock and no random ids, so two tabs get the same result. */
export function migrateText(text: string): AlmanacData | undefined {
  try {
    const old: unknown = JSON.parse(text);
    if (!isObj(old) || old.version !== 1 || !isObj(old.timer)) return undefined;
    return parseData({
      ...emptyData,
      tasks: each(old.tasks, (task) => ({ ...task, time: null })),
      habits: old.habits,
      timer: withRef(old.timer),
      sessions: each(old.sessions, withRef),
    });
  } catch {
    return undefined;
  }
}
