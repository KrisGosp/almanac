import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { retryWaitMs } from "../domain/retry";
import { getJson } from "../platform/http";
import { isTabVisible, onTabWake } from "../platform/tab";
import { refreshNow } from "./useNow";

export type Remote<T> = { status: "loading" } | { status: "ok"; value: T } | { status: "failed" };
/** Requests with the same key are one request, so a key always has the same URL and parser. */
export type ApiRequest<T> = { key: string; url: string; parse: (json: unknown) => T | undefined };
type Entry<T> = { subscribe: (listener: () => void) => () => void; snapshot: () => Remote<T> };

const loading: Remote<never> = { status: "loading" };
const getLoading = () => loading;
const idle: Entry<never> = { subscribe: () => () => {}, snapshot: getLoading };

function createEntry<T>({ url, parse }: ApiRequest<T>): Entry<T> {
  const listeners = new Set<() => void>();
  let remote: Remote<T> = loading;
  let failures = 0;
  let inFlight = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopWake = () => {};

  // Every trigger calls run, and only this guard decides. A trigger that comes while the tab is hidden or nobody listens is dropped, because the next wake or listener calls run again.
  async function run() {
    if (inFlight || remote.status === "ok" || listeners.size === 0 || !isTabVisible()) return;
    clearTimeout(timer);
    inFlight = true;
    const value = parse(await getJson(url));
    inFlight = false;
    if (value === undefined) {
      failures++;
      remote = { status: "failed" };
      timer = setTimeout(retry, retryWaitMs(failures));
    } else {
      remote = { status: "ok", value };
    }
    for (const listener of listeners) listener();
  }

  /** After a sleep the page can still show yesterday. Render today first, so that a past day's request has no listener left. */
  function retry() {
    flushSync(refreshNow);
    void run();
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        stopWake = onTabWake(retry);
        void run();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stopWake();
      };
    },
    snapshot: () => remote,
  };
}

const entries = new Map<string, Entry<unknown>>();

function entryOf<T>(request: ApiRequest<T>): Entry<T> {
  let entry = entries.get(request.key) as Entry<T> | undefined;
  if (!entry) {
    entry = createEntry(request);
    entries.set(request.key, entry);
  }
  return entry;
}

/** The shared state of a request. It starts with its first user, and a failed one is tried again until it succeeds. */
export function useRemote<T>(request: ApiRequest<T> | null): Remote<T> {
  const { subscribe, snapshot } = request === null ? idle : entryOf(request);
  return useSyncExternalStore(subscribe, snapshot, getLoading);
}
