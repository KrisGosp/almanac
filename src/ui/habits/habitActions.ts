import type { HabitId } from "../../domain/data";
import type { Day } from "../../domain/dates";
import { addHabit, removeHabit, toggleHabitDay } from "../../domain/habits";
import { change, newId } from "../useAlmanac";

export const habitActions = {
  add: (name: string) => change((data) => addHabit(data, name, newId<HabitId>())),
  remove: (id: HabitId) => change((data) => removeHabit(data, id)),
  toggle: (id: HabitId, day: Day) => change((data) => toggleHabitDay(data, id, day)),
};
