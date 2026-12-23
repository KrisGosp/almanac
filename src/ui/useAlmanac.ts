import { useSyncExternalStore } from "react";
import { emptyData, parseDataText, type AlmanacData, type TaskId } from "../domain/data";
import { migrateText } from "../domain/dataV1";
import type { Day } from "../domain/dates";
import { tickTask } from "../domain/focus";
import { addTask, moveTask, removeTask } from "../domain/tasks";
import { backupRaw, onExternalChange, readMvpRaw, readRaw, writeRaw } from "../platform/storage";

const listeners = new Set<() => void>();
type Saved = {
  /** The text under `almanac.v2`, or null while that key is absent. */
  raw: string | null;
  /** The text under the MVP's key, read only while `almanac.v2` is absent. */
  mvp: string | null;
  data: AlmanacData;
  unreadable: boolean;
};
let cache: Saved | undefined;

/** Every read and every write starts here. While `almanac.v2` is absent, that is the migrated MVP data, never empty data. */
function load(): Saved {
  const raw = readRaw();
  const mvp = raw === null ? readMvpRaw() : null;
  if (cache?.raw === raw && cache.mvp === mvp) return cache;
  const parsed = raw !== null ? parseDataText(raw) : mvp !== null ? migrateText(mvp) : emptyData;
  cache = { raw, mvp, data: parsed ?? emptyData, unreadable: parsed === undefined };
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const stop = onExternalChange(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
}

function getSnapshot(): AlmanacData {
  return load().data;
}

function getServerSnapshot(): AlmanacData {
  return emptyData;
}

export function change(apply: (data: AlmanacData) => AlmanacData) {
  const { raw, data, unreadable } = load();
  const next = apply(data);
  if (next === data) return;
  if (raw !== null && unreadable) backupRaw(raw, Date.now());
  writeRaw(JSON.stringify(next));
  for (const listener of listeners) listener();
}

/** For a write that the page makes by itself. If it fails, the page goes on with what `load` reads, and the next write tries again. */
export function changeQuietly(apply: (data: AlmanacData) => AlmanacData) {
  try {
    change(apply);
  } catch (error) {
    console.warn("Almanac could not save", error);
  }
}

/** Writes `almanac.v2` once, also when there is nothing to copy, so a later change in a tab still open on the MVP never appears here. */
export function saveFirstCopy() {
  if (readRaw() === null) changeQuietly((data) => ({ ...data }));
}

export const newId = <T extends string>() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` as T;

export const actions = {
  add: (title: string, day: Day) => change((data) => addTask(data, title, day, newId())),
  toggle: (id: TaskId, today: Day) => change((data) => tickTask(data, id, Date.now(), today)),
  remove: (id: TaskId) => change((data) => removeTask(data, id)),
  move: (id: TaskId, day: Day, today: Day) => change((data) => moveTask(data, id, day, today)),
};

export function useAlmanac(): AlmanacData {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
