// PROTOTYPE, throwaway. Five weeks of habits and focus sessions, always relative to now.
import type { AlmanacData, Habit, HabitId, Session, Task, TaskId } from "../../domain/data";
import { addDays, sofiaDate, type SofiaDate } from "../../domain/dates";
import { sofiaMinutes } from "./shared";

const minute = 60_000;

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fakeData(now: number): AlmanacData {
  const rnd = random(11);
  const today = sofiaDate(now);
  const midnight = now - (now % minute) - sofiaMinutes(now) * minute;

  // Good and bad days, so that days differ from each other. Two in five are good, one in five is bad.
  const mood = Array.from({ length: 42 }, () => rnd());
  const likely = (ago: number, chance: number) => (mood[ago] > 0.6 ? true : mood[ago] < 0.2 ? false : rnd() < chance);

  const habit = (id: string, name: string, done: (ago: number) => boolean): Habit => {
    const doneDays: SofiaDate[] = [];
    for (let ago = 41; ago >= 0; ago--) if (done(ago)) doneDays.push(addDays(today, -ago));
    return { id: `fake-${id}` as HabitId, name, doneDays };
  };
  const habits = [
    habit("walk", "Walk outside", (ago) => ago <= 16 || (ago !== 17 && likely(ago, 0.6))),
    habit("read", "Read 20 pages", (ago) => ago >= 1 && (ago <= 12 || (ago !== 13 && likely(ago, 0.6)))),
    habit("phone", "No phone in bed", (ago) => ago === 0 || (ago !== 1 && likely(ago, 0.4))),
    habit("stretch", "Stretch for ten minutes", (ago) => ago >= 1 && ago <= 9 && ago !== 5),
    habit("good", "Write down one thing that went well today", (ago) => ago <= 2 || (ago !== 3 && likely(ago, 0.6))),
    habit("guitar", "Practise guitar", (ago) => ago >= 15 && likely(ago, 0.5)),
  ];

  const task = (id: string, title: string, inDays: number, done = false): Task => ({ id: `fake-${id}` as TaskId, title, day: addDays(today, inDays), done });
  const open = [
    task("outline", "Finish the talk outline", 0),
    task("landlord", "Reply to the landlord", 0),
    task("budget", "Plan the January budget", 0),
    task("presents", "Wrap the presents", 1),
    task("photos", "Sort the summer photos and send the good ones to the family", 3),
  ];
  const past = [
    task("intro", "Draft the talk intro", -2, true),
    task("login", "Fix the login bug", -4, true),
    task("tax", "Read the tax letter", -9, true),
    task("lease", "Review the lease", -15, true),
  ];
  const ids = [...open.slice(0, 3), ...past].map((entry) => entry.id);

  const sessions: Session[] = [];
  for (let ago = 34; ago >= 1; ago--) {
    const weekday = new Date(`${addDays(today, -ago)}T00:00Z`).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const count = weekend ? 1 + Math.floor(rnd() * 2) - (weekday === 0 ? 1 : 0) : 3 + Math.floor(rnd() * 4);
    let at = 8 * 60 + 20 + Math.floor(rnd() * 80);
    const pair = [ids[Math.floor(rnd() * ids.length)], ids[Math.floor(rnd() * ids.length)]];
    for (let i = 0; i < count; i++) {
      const minutes = rnd() < 0.72 ? 25 : 6 + Math.floor(rnd() * 18);
      at += minutes;
      const taskId = ago === 3 && i === 0 ? ("fake-deleted" as TaskId) : pair[rnd() < 0.65 ? 0 : 1];
      sessions.push({ taskId, endedAtMs: midnight - ago * 1440 * minute + at * minute, minutes });
      at += rnd() < 0.55 ? 6 + Math.floor(rnd() * 10) : 50 + Math.floor(rnd() * 100);
    }
  }
  const earlier = [
    { ago: 124, minutes: 25, id: ids[1] },
    { ago: 84, minutes: 14, id: ids[1] },
    { ago: 49, minutes: 25, id: ids[0] },
    { ago: 16, minutes: 25, id: ids[0] },
  ];
  for (const { ago, minutes, id } of earlier) {
    const endedAtMs = now - ago * minute;
    if (endedAtMs - minutes * minute > midnight) sessions.push({ taskId: id, endedAtMs, minutes });
  }

  return { version: 1, tasks: [...past, ...open], habits, sessions, timer: { kind: "idle", taskId: ids[0] } };
}
