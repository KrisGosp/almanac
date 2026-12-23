"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FocusView } from "./focus/FocusView";
import { HabitsView } from "./habits/HabitsView";
import { Header, type View } from "./Header";
import { PlanView } from "./plan/PlanView";
import { saveFirstCopy, useAlmanac } from "./useAlmanac";
import { useForecast } from "./useForecast";
import { useToday } from "./useToday";

export function App() {
  const [view, setView] = useState<View>("plan");
  const { city } = useAlmanac();
  const today = useToday();
  const forecast = useForecast(city, today);
  useEffect(saveFirstCopy, []);
  const picker = useRef<HTMLSelectElement>(null);
  const chooseTask = () => {
    flushSync(() => setView("focus"));
    picker.current?.focus();
  };
  return (
    <div className="app">
      <Header view={view} onView={setView} cityName={today === null ? null : city.name} forecast={forecast} />
      <main>
        {view === "plan" && today !== null && <PlanView today={today} forecast={forecast} onChooseTask={chooseTask} />}
        {view === "habits" && <HabitsView />}
        {view === "focus" && <FocusView picker={picker} />}
      </main>
    </div>
  );
}
