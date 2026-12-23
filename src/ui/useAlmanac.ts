import { useSyncExternalStore } from "react";
import { emptyData, parseDataText, type AlmanacData, type TaskId } from "../domain/data";
import type { SofiaDate } from "../domain/dates";
import { tickTask } from "../domain/focus";
import { addTask, moveTask, removeTask } from "../domain/tasks";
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
  const parsed = raw === null ? emptyData : parseDataText(raw);
  const current = parsed ?? emptyData;
  const next = apply(current);
  if (next === current) return;
  if (raw !== null && !parsed) backupRaw(raw, Date.now());
  writeRaw(JSON.stringify(next));
  for (const listener of listeners) listener();
}

export const newId = <T extends string>() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` as T;

export const actions = {
  add: (title: string, day: SofiaDate) => change((data) => addTask(data, title, day, newId())),
  toggle: (id: TaskId, today: SofiaDate) => change((data) => tickTask(data, id, Date.now(), today)),
  remove: (id: TaskId) => change((data) => removeTask(data, id)),
  move: (id: TaskId, day: SofiaDate, today: SofiaDate) => change((data) => moveTask(data, id, day, today)),
};

export function useAlmanac(): AlmanacData {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
