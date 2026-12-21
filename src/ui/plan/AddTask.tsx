import { useState } from "react";
import type { SofiaDate } from "../../domain/dates";

export function AddTask({ day, label, onAdd }: { day: SofiaDate; label: string; onAdd: (title: string, day: SofiaDate) => void }) {
  const [title, setTitle] = useState("");
  return (
    <input
      className="add-task"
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
