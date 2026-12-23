import type { TaskId } from "../../domain/data";
import { dayIn } from "../../domain/dates";
import { choose, finish, pause, reset, start } from "../../domain/focus";
import { change } from "../useAlmanac";

export const focusActions = {
  choose: (id: TaskId | null) => change((data) => choose(data, id)),
  start: () => {
    const now = Date.now();
    change((data) => start(data, now));
  },
  pause: () => {
    const now = Date.now();
    change((data) => pause(data, now));
  },
  reset: () => {
    const now = Date.now();
    change((data) => reset(data, now));
  },
  finish: () => {
    const now = Date.now();
    change((data) => finish(data, now, dayIn(data.city.timeZone, now)));
  },
};
