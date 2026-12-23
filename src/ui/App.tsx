"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { sofiaDate } from "../domain/dates";
import { FocusView } from "./focus/FocusView";
import { HabitsView } from "./habits/HabitsView";
import { Header, type View } from "./Header";
import { PlanView } from "./plan/PlanView";
import { saveFirstCopy } from "./useAlmanac";
import { useForecast } from "./useForecast";
import { useNow } from "./useNow";

export function App() {
  const [view, setView] = useState<View>("plan");
  const now = useNow();
  const today = now === null ? null : sofiaDate(now);
  const forecast = useForecast(today);
  useEffect(saveFirstCopy, []);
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
        {view === "habits" && <HabitsView />}
        {view === "focus" && <FocusView picker={picker} />}
      </main>
    </div>
  );
}
