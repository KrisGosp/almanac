// PROTOTYPE, throwaway. The floating bar; not part of any design.
import { useEffect } from "react";
import { sessionMs } from "../../domain/focus";
import { change, useAlmanac } from "../useAlmanac";
import { setParam, useParam } from "./params";
import "./switcher.css";

const variants = ["now", "A", "B", "C"];
const names: Record<string, Record<string, string>> = {
  habits: { now: "Current design", A: "A: Today first", B: "B: Chains", C: "C: Moon calendar" },
  focus: { now: "Current design", A: "A: Session log", B: "B: Week map", C: "C: Sun path" },
};

export function Switcher({ view }: { view: string }) {
  const variant = useParam("variant", "A");
  const empty = useParam("data", "fake") === "empty";
  const { timer } = useAlmanac();
  const step = (by: number) => setParam("variant", variants[(variants.indexOf(variant) + by + variants.length) % variants.length]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  if (!(view in names)) return null;
  const nearlyDone = () =>
    change((data) => (data.timer.taskId === null ? data : { ...data, timer: { kind: "running", taskId: data.timer.taskId, startedAtMs: Date.now() - sessionMs + 3000, bankedMs: 0 } }));
  return (
    <aside className="switcher" aria-label="Prototype controls">
      <button type="button" aria-label="Previous variant" onClick={() => step(-1)}>
        ←
      </button>
      <strong>{names[view][variant]}</strong>
      <button type="button" aria-label="Next variant" onClick={() => step(1)}>
        →
      </button>
      {view === "focus" && (
        <button type="button" disabled={timer.taskId === null} onClick={nearlyDone}>
          Jump to last 3 s
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          setParam("data", empty ? "fake" : "empty");
          window.location.reload();
        }}
      >
        {empty ? "Use fake data" : "Try it empty"}
      </button>
    </aside>
  );
}
