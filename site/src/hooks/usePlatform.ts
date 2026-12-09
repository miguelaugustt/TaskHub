import { useEffect, useState } from "react";
import type { Task } from "../types";

export const useWindowsEnvironment = () => {
  const [isWindows, setIsWindows] = useState(false);
  const [isElectron, setIsElectron] = useState(false);

  useEffect(() => {
    // Detecta se está rodando no Windows
    const platform = navigator.userAgent;
    setIsWindows(platform.includes("Win"));

    // Detecta se está rodando no Electron (aplicativo desktop)
    const electronDetected = !!(
      (window as unknown as { process?: { platform: string }; require?: (module: string) => unknown })?.process?.platform === "win32" ||
      (window as unknown as { process?: { platform: string }; require?: (module: string) => unknown })?.require?.("electron") ||
      (window as unknown as { process?: { platform: string }})?.process?.platform
    );
    setIsElectron(electronDetected);
  }, []);

  return { isWindows, isElectron };
};

export const useOverdueNotification = (tasks: Task[]) => {
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);

  useEffect(() => {
    const now = new Date();
    const overdue = tasks.filter((task) => {
      if (task.status === "atrasada") return true;
      if (task.dueDate && task.status !== "concluida") {
        const dueDate = new Date(task.dueDate);
        if (!task.dueTime) {
          dueDate.setHours(23, 59, 59, 999); // Final do dia se não tem hora
        }
        return dueDate < now;
      }
      return false;
    });

    setOverdueTasks(overdue);
  }, [tasks]);

  return overdueTasks;
};

export const useTaskCounts = (tasks: Task[]) => {
  return {
    total: tasks.length,
    pending: tasks.filter(t => t.status === "pendente").length,
    inProgress: tasks.filter(t => t.status === "em_andamento").length,
    completed: tasks.filter(t => t.status === "concluida").length,
    overdue: tasks.filter(t => t.status === "atrasada").length,
    today: tasks.filter(t => {
      if (!t.dueDate) return false;
      const taskDate = new Date(t.dueDate);
      const today = new Date();
      return taskDate.toDateString() === today.toDateString();
    }).length,
  };
};

export default useWindowsEnvironment;