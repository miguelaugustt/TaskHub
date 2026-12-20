import type { Task } from "../types";
import { getTaskDueTimestamp } from "./date";

type Deadline = Pick<Task, "dueDate" | "dueTime" | "reminder">;

export function reminderTime(task: Deadline, minutes: number) {
  if (
    !task.dueDate ||
    !task.dueTime ||
    !Number.isInteger(minutes) ||
    minutes <= 0
  )
    return undefined;
  const due = getTaskDueTimestamp(task.dueDate, task.dueTime);
  return due === null
    ? undefined
    : new Date(due - minutes * 60000).toISOString();
}

export function reminderMinutes(task: Deadline) {
  if (!task.dueTime || !task.reminder) return 0;
  const due = getTaskDueTimestamp(task.dueDate, task.dueTime);
  if (due === null) return 0;
  const minutes = Math.round((due - Date.parse(task.reminder)) / 60000);
  return minutes > 0 ? minutes : 0;
}

export function activeReminder(task: Task) {
  if (
    task.status === "concluida" ||
    task.status === "cancelada" ||
    !task.reminder ||
    !reminderMinutes(task)
  )
    return null;
  return {
    when: Date.parse(task.reminder),
    due: getTaskDueTimestamp(task.dueDate, task.dueTime)!,
  };
}
