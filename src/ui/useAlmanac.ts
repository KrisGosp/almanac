import { useSyncExternalStore } from "react";
import { emptyData, parseDataText, type AlmanacData, type TaskId } from "../domain/data";
import type { SofiaDate } from "../domain/dates";
import { addTask, moveTask, removeTask, toggleTask } from "../domain/tasks";
import { backupRaw, onExternalChange, readRaw, writeRaw } from "../platform/storage";

const listeners = new Set<() => void>();
let cache: { raw: string | null; data: AlmanacData } = { raw: null, data: emptyData };

function subscribe(listener: () => void) {
  listeners.add(listener);
  const stop = onExternalChange(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
}

function getSnapshot(): AlmanacData {
  const raw = readRaw();
  if (raw !== cache.raw) cache = { raw, data: raw === null ? emptyData : (parseDataText(raw) ?? emptyData) };
  return cache.data;
}

function getServerSnapshot(): AlmanacData {
  return emptyData;
}

export function change(apply: (data: AlmanacData) => AlmanacData) {
  const raw = readRaw();
  let current = emptyData;
  if (raw !== null) {
    const parsed = parseDataText(raw);
    if (parsed) current = parsed;
    else backupRaw(raw, Date.now());
  }
  writeRaw(JSON.stringify(apply(current)));
  for (const listener of listeners) listener();
}

export const newId = <T extends string>() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` as T;

export const actions = {
  add: (title: string, day: SofiaDate) => change((data) => addTask(data, title, day, newId())),
  toggle: (id: TaskId, today: SofiaDate) => change((data) => toggleTask(data, id, today)),
  remove: (id: TaskId) => change((data) => removeTask(data, id)),
  move: (id: TaskId, day: SofiaDate) => change((data) => moveTask(data, id, day)),
};

export function useAlmanac(): AlmanacData {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
