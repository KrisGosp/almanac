import { useState } from "react";
import type { Day } from "../../domain/dates";

export function AddTask({ day, label, onAdd }: { day: Day; label: string; onAdd: (title: string, day: Day) => void }) {
  const [title, setTitle] = useState("");
  return (
    <input
      className="text-field add-task"
      type="text"
      aria-label={label}
      placeholder="Add a task"
      value={title}
      onChange={(event) => setTitle(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        if (title.trim() === "") return;
        onAdd(title, day);
        setTitle("");
      }}
    />
  );
}
