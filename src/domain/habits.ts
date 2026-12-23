import { addDays, daysBetween, daysUntil, type SofiaDate } from "./dates";
import type { AlmanacData, Habit, HabitId } from "./data";

export const habitWindow = 28;

const hasHabit = (data: AlmanacData, id: HabitId) => data.habits.some((habit) => habit.id === id);

function withHabits(data: AlmanacData, habits: readonly Habit[]): AlmanacData {
  return { ...data, habits };
}

export function addHabit(data: AlmanacData, name: string, id: HabitId): AlmanacData {
  const trimmed = name.trim();
  if (trimmed === "") return data;
  return withHabits(data, [...data.habits, { id, name: trimmed, doneDays: [] }]);
}

export function removeHabit(data: AlmanacData, id: HabitId): AlmanacData {
  if (!hasHabit(data, id)) return data;
  return withHabits(
    data,
    data.habits.filter((habit) => habit.id !== id),
  );
}

export function toggleHabitDay(data: AlmanacData, id: HabitId, day: SofiaDate): AlmanacData {
  if (!hasHabit(data, id)) return data;
  return withHabits(
    data,
    data.habits.map((habit) => {
      if (habit.id !== id) return habit;
      if (habit.doneDays.includes(day)) return { ...habit, doneDays: habit.doneDays.filter((done) => done !== day) };
      return { ...habit, doneDays: [...habit.doneDays, day].sort() };
    }),
  );
}

export function habitDays(today: SofiaDate): readonly SofiaDate[] {
  return daysUntil(today, habitWindow);
}

/** The four weeks before today, newest week first. The days of a week are oldest first, so the weeks line up by weekday. */
export function weeksBefore(today: SofiaDate): readonly (readonly SofiaDate[])[] {
  return [1, 8, 15, 22].map((ago) => daysUntil(addDays(today, -ago), 7));
}

export function streak(habit: Habit, today: SofiaDate): number {
  const done = new Set(habit.doneDays);
  let day = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (done.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** One line that says where a habit stands. */
export function habitStanding(habit: Habit, today: SofiaDate): string {
  const count = streak(habit, today);
  const earlier = habit.doneDays.findLast((day) => day < today);
  if (habit.doneDays.includes(today)) {
    if (count > 1) return `${count} days in a row`;
    return earlier === undefined ? "Started today" : "Started again today";
  }
  if (count > 0) return `Tick today to make it ${count + 1} days`;
  return earlier === undefined ? "Not started yet" : `Last done ${daysBetween(earlier, today)} days ago`;
}
