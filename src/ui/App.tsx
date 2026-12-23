"use client";

import { useRef } from "react";
import { flushSync } from "react-dom";
import { sofiaDate } from "../domain/dates";
import { FocusView } from "./focus/FocusView";
import { HabitsView } from "./habits/HabitsView";
import { Header, type View } from "./Header";
import { PlanView } from "./plan/PlanView";
import { FocusA } from "./prototype/FocusA";
import { FocusB } from "./prototype/FocusB";
import { FocusC } from "./prototype/FocusC";
import { HabitsA } from "./prototype/HabitsA";
import { HabitsB } from "./prototype/HabitsB";
import { HabitsC } from "./prototype/HabitsC";
import { prototyping } from "./prototype/memory";
import { setParam, useParam } from "./prototype/params";
import { Switcher } from "./prototype/Switcher";
import { useForecast } from "./useForecast";
import { useNow } from "./useNow";

// PROTOTYPE: ?variant= picks the design of the Habits and Focus tabs.
const habitVariants: Record<string, () => React.ReactNode> = { A: HabitsA, B: HabitsB, C: HabitsC };
const focusVariants: Record<string, () => React.ReactNode> = { A: FocusA, B: FocusB, C: FocusC };

export function App() {
  const view = useParam("view", "plan") as View;
  const setView = (next: View) => setParam("view", next);
  const variant = useParam("variant", "A");
  const Habits = prototyping ? habitVariants[variant] : undefined;
  const Focus = prototyping ? focusVariants[variant] : undefined;
  const now = useNow();
  const today = now === null ? null : sofiaDate(now);
  const forecast = useForecast(today);
  const picker = useRef<HTMLSelectElement>(null);
  const chooseTask = () => {
    flushSync(() => setView("focus"));
    picker.current?.focus();
  };
  return (
    <div className="app">
      <Header view={view} onView={setView} forecast={forecast} />
      <main>
        {view === "plan" && today !== null && <PlanView today={today} forecast={forecast} onChooseTask={chooseTask} />}
        {view === "habits" && (Habits ? <Habits /> : <HabitsView />)}
        {view === "focus" && (Focus ? <Focus /> : <FocusView picker={picker} />)}
      </main>
      {prototyping && <Switcher view={view} />}
    </div>
  );
}
