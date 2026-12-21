"use client";

import { useState } from "react";
import { sofiaDate } from "../domain/dates";
import { FocusView } from "./focus/FocusView";
import { HabitsView } from "./habits/HabitsView";
import { Header, type View } from "./Header";
import { PlanView } from "./plan/PlanView";
import { useNow } from "./useNow";

export function App() {
  const [view, setView] = useState<View>("plan");
  const now = useNow();
  const today = now === null ? null : sofiaDate(now);
  return (
    <div className="app">
      <Header view={view} onView={setView} />
      <main>
        {view === "plan" && today !== null && <PlanView today={today} />}
        {view === "habits" && <HabitsView />}
        {view === "focus" && <FocusView />}
      </main>
    </div>
  );
}
