import { addDays, type SofiaDate } from "./dates";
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
  return Array.from({ length: habitWindow }, (_, i) => addDays(today, i - (habitWindow - 1)));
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
