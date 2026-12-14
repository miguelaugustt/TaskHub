import React from "react";
import type {
  Automation,
  Device,
  SyncLogEntry,
  Task,
  TaskStatus,
  UserPreferences,
} from "../types";
import { useAuth } from "./AuthContext";
import { isTaskOverdue } from "../utils/date";
import {
  generateId,
  safeJsonParse,
  validateAutomationPath,
} from "../utils/security";
import { isSupabaseConfigured } from "../services/supabase";
import { loadUserData, queueUserDataSave } from "../services/cloudStore";
import {
  isRealAutomationAvailable,
  runAutomationOnDesktop,
  showDesktopNotification,
} from "../services/desktopBridge";
import {
  isAndroidNative,
  scheduleTaskReminders,
} from "../services/nativeMobile";

interface PersistedUserData {
  tasks: Task[];
  automations: Automation[];
  devices: Device[];
  preferences: UserPreferences;
  syncHistory: SyncLogEntry[];
}

interface DataContextValue {
  tasks: Task[];
  automations: Automation[];
  devices: Device[];
  preferences: UserPreferences;
  syncHistory: SyncLogEntry[];
  addTask: (task: Omit<Task, "id" | "createdAt">) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskStatus: (id: string) => void;
  addAutomation: (
    automation: Omit<Automation, "id" | "lastRun" | "nextRun" | "status">,
  ) => Automation;
  updateAutomation: (id: string, updates: Partial<Automation>) => void;
  deleteAutomation: (id: string) => void;
  toggleAutomation: (id: string) => void;
  executeAutomation: (id: string) => Promise<{
    output: string;
    executedAt: string;
    ok: boolean;
    simulated: boolean;
  }>;
  addDevice: (device: Omit<Device, "id" | "lastConnected">) => Device;
  setMasterDevice: (id: string) => void;
  toggleDeviceConnection: (id: string) => void;
  removeDevice: (id: string) => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  triggerSync: () => SyncLogEntry;
  exportUserData: () => string;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  language: "pt-BR",
  timezone: "America/Sao_Paulo",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "24h",
  notifications: true,
  autoSync: true,
  syncIntervalMinutes: 15,
  twoFactorEnabled: false,
  lastSyncAt: new Date().toISOString(),
};

function createEmptyData(): PersistedUserData {
  return {
    tasks: [],
    automations: [],
    devices: [],
    preferences: DEFAULT_PREFERENCES,
    syncHistory: [],
  };
}

function normalizeTaskOverdueStatus(tasks: Task[]): Task[] {
  return tasks.map((task) => {
    if (
      task.status !== "concluida" &&
      task.status !== "cancelada" &&
      task.dueDate &&
      isTaskOverdue(task.dueDate, task.dueTime)
    ) {
      return { ...task, status: "atrasada" };
    }
    return task;
  });
}

function isValidPersistedData(v: unknown): v is PersistedUserData {
  if (typeof v !== "object" || v === null) return false;
  const obj = v as PersistedUserData;
  return (
    Array.isArray(obj.tasks) &&
    Array.isArray(obj.automations) &&
    Array.isArray(obj.devices)
  );
}

const AUTOMATION_RUN_GUARD_KEY = "taskhub_automation_runs_v1";
const AUTOMATION_RUN_GUARD_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function loadAutomationRunGuard(): Record<string, number> {
  try {
    const raw = localStorage.getItem(AUTOMATION_RUN_GUARD_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const now = Date.now();
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
      ([, value]) =>
        typeof value === "number" &&
        Number.isFinite(value) &&
        now - value < AUTOMATION_RUN_GUARD_TTL_MS,
    );
    return Object.fromEntries(entries) as Record<string, number>;
  } catch {
    return {};
  }
}

function saveAutomationRunGuard(guard: Record<string, number>): void {
  try {
    const cutoff = Date.now() - AUTOMATION_RUN_GUARD_TTL_MS;
    for (const key of Object.keys(guard)) {
      if (guard[key] < cutoff) delete guard[key];
    }
    localStorage.setItem(AUTOMATION_RUN_GUARD_KEY, JSON.stringify(guard));
  } catch {
    // localStorage indisponível ou sem quota: o guard fica só em memória.
  }
}

const DataContext = React.createContext<DataContextValue | undefined>(
  undefined,
);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const storageKey = userId ? `taskhub_data_v2_${userId}` : null;

  const [data, setData] = React.useState<PersistedUserData>(() =>
    createEmptyData(),
  );

  // Carrega dados do usuário autenticado (Supabase ou cache local)
  React.useEffect(() => {
    if (!userId) {
      setData(createEmptyData());
      return;
    }

    let active = true;
    const localKey = `taskhub_data_v2_${userId}`;

    const loadLocal = () => {
      const raw = localStorage.getItem(localKey);
      const parsed = safeJsonParse<PersistedUserData>(
        raw,
        isValidPersistedData,
      );

      if (parsed) {
        setData({
          ...parsed,
          tasks: normalizeTaskOverdueStatus(parsed.tasks),
          preferences: {
            ...DEFAULT_PREFERENCES,
            ...(parsed.preferences || {}),
          },
          syncHistory: Array.isArray(parsed.syncHistory)
            ? parsed.syncHistory
            : [],
        });
      } else {
        const empty = createEmptyData();
        localStorage.setItem(localKey, JSON.stringify(empty));
        setData(empty);
      }
    };

    if (isSupabaseConfigured) {
      loadUserData(userId)
        .then((snapshot) => {
          if (!active) return;
          if (!snapshot) {
            loadLocal();
            return;
          }
          setData({
            tasks: normalizeTaskOverdueStatus(snapshot.tasks),
            automations: snapshot.automations,
            devices: snapshot.devices,
            preferences: {
              ...DEFAULT_PREFERENCES,
              ...(snapshot.preferences || {}),
            },
            syncHistory: snapshot.syncHistory,
          });
        })
        .catch((error: unknown) => {
          console.error("Falha ao carregar dados da nuvem:", error);
          if (active) loadLocal();
        });

      return () => {
        active = false;
      };
    }

    loadLocal();
    return () => {
      active = false;
    };
  }, [userId]);

  const updateAndPersist = React.useCallback(
    (updater: (prev: PersistedUserData) => PersistedUserData) => {
      setData((prev) => {
        const next = updater(prev);
        if (storageKey) {
          localStorage.setItem(storageKey, JSON.stringify(next));
        }
        if (isSupabaseConfigured && userId) {
          queueUserDataSave(userId, next);
        }
        return next;
      });
    },
    [storageKey, userId],
  );

  // Tarefas
  const addTask = React.useCallback(
    (taskInput: Omit<Task, "id" | "createdAt">): Task => {
      let computedStatus: TaskStatus = taskInput.status;
      if (
        computedStatus !== "concluida" &&
        computedStatus !== "cancelada" &&
        taskInput.dueDate &&
        isTaskOverdue(taskInput.dueDate, taskInput.dueTime)
      ) {
        computedStatus = "atrasada";
      }

      const newTask: Task = {
        ...taskInput,
        id: generateId("tsk"),
        createdAt: new Date().toISOString(),
        status: computedStatus,
        completedAt:
          computedStatus === "concluida" ? new Date().toISOString() : undefined,
      };
      updateAndPersist((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
      return newTask;
    },
    [updateAndPersist],
  );

  const updateTask = React.useCallback(
    (id: string, updates: Partial<Task>) => {
      updateAndPersist((prev) => ({
        ...prev,
        tasks: normalizeTaskOverdueStatus(
          prev.tasks.map((t) => {
            if (t.id !== id) return t;
            const merged = { ...t, ...updates };
            if (updates.status === "concluida" && !merged.completedAt) {
              merged.completedAt = new Date().toISOString();
            } else if (updates.status && updates.status !== "concluida") {
              merged.completedAt = undefined;
            }
            return merged;
          }),
        ),
      }));
    },
    [updateAndPersist],
  );

  const deleteTask = React.useCallback(
    (id: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
    },
    [updateAndPersist],
  );

  const toggleTaskStatus = React.useCallback(
    (id: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== id) return t;
          return {
            ...t,
            status: t.status === "concluida"
              ? (t.dueDate && isTaskOverdue(t.dueDate, t.dueTime) ? "atrasada" : "pendente")
              : "concluida",
            completedAt: t.status === "concluida" ? new Date().toISOString() : undefined,
          };
        }),
      }));
    },
    [updateAndPersist],
  );

  // Automações
  const addAutomation = React.useCallback(
    (
      input: Omit<Automation, "id" | "lastRun" | "nextRun" | "status">,
    ): Automation => {
      const check = validateAutomationPath(input.filePath);
      if (!check.valid) {
        throw new Error(check.error || "Caminho de script inválido.");
      }

      const newAutomation: Automation = {
        ...input,
        id: generateId("aut"),
        status: input.enabled
          ? input.schedule
            ? "scheduled"
            : "active"
          : "disabled",
        nextRun:
          input.enabled && input.schedule
            ? new Date(Date.now() + 3_600_000).toISOString()
            : undefined,
      };
      updateAndPersist((prev) => ({
        ...prev,
        automations: [newAutomation, ...prev.automations],
      }));
      return newAutomation;
    },
    [updateAndPersist],
  );

  const updateAutomation = React.useCallback(
    (id: string, updates: Partial<Automation>) => {
      if (updates.filePath !== undefined) {
        const check = validateAutomationPath(updates.filePath);
        if (!check.valid) {
          throw new Error(check.error || "Caminho de script inválido.");
        }
      }
      updateAndPersist((prev) => ({
        ...prev,
        automations: prev.automations.map((a) => {
          if (a.id !== id) return a;
          const merged = { ...a, ...updates };
          if (updates.enabled !== undefined) {
            merged.status = merged.enabled
              ? merged.schedule
                ? "scheduled"
                : "active"
              : "disabled";
          }
          return merged;
        }),
      }));
    },
    [updateAndPersist],
  );

  const deleteAutomation = React.useCallback(
    (id: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        automations: prev.automations.filter((a) => a.id !== id),
      }));
    },
    [updateAndPersist],
  );

  const toggleAutomation = React.useCallback(
    (id: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        automations: prev.automations.map((a) => {
          if (a.id !== id) return a;
          const nextEnabled = !a.enabled;
          return {
            ...a,
            enabled: nextEnabled,
            status: nextEnabled
              ? a.schedule
                ? "scheduled"
                : "active"
              : "disabled",
          };
        }),
      }));
    },
    [updateAndPersist],
  );

  const executeAutomation = React.useCallback(
    async (
      id: string,
    ): Promise<{
      output: string;
      executedAt: string;
      ok: boolean;
      simulated: boolean;
    }> => {
      const target = data.automations.find((a) => a.id === id);
      if (!target) {
        throw new Error("Automação não encontrada.");
      }
      if (!target.enabled) {
        throw new Error("Ative a automação antes de executá-la.");
      }
      const check = validateAutomationPath(target.filePath);
      if (!check.valid) {
        throw new Error(check.error || "Caminho de script inválido.");
      }

      if (isRealAutomationAvailable()) {
        const result = await runAutomationOnDesktop({
          id: target.id,
          filePath: target.filePath,
          permissions: target.permissions,
        });

        if (!result) {
          throw new Error("Executor local indisponível.");
        }

        updateAndPersist((prev) => ({
          ...prev,
          automations: prev.automations.map((automation) =>
            automation.id === id
              ? {
                  ...automation,
                  lastRun: result.executedAt,
                  status: result.ok ? "active" : "error",
                }
              : automation,
          ),
        }));

        return {
          output: result.output,
          executedAt: result.executedAt,
          ok: result.ok,
          simulated: false,
        };
      }

      const executedAt = new Date().toISOString();
      updateAndPersist((prev) => ({
        ...prev,
        automations: prev.automations.map((automation) =>
          automation.id === id
            ? { ...automation, lastRun: executedAt, status: "active" }
            : automation,
        ),
      }));

      return {
        executedAt,
        ok: true,
        simulated: true,
        output: [
          "[TaskHub Web] Execução simulada.",
          `[TaskHub Web] O script ${target.filePath} é executado de verdade apenas no aplicativo Windows, com o app aberto.`,
          "[TaskHub Web] Nenhum processo foi iniciado neste navegador.",
        ].join("\n"),
      };
    },
    [data.automations, updateAndPersist],
  );

  // Alarme de tarefas próximas: agenda notificação 5 minutos antes do horário
  React.useEffect(() => {
    if (!user || !data.preferences.notifications) return;

    const now = Date.now();
    const fiveMinutesMs = 5 * 60 * 1000;

    const pendingTaskAlarms = data.tasks.filter((t) => {
      if (t.status === "concluida" || t.status === "cancelada") return false;
      if (!t.dueDate) return false;
      const dueDateTime = t.dueTime
        ? new Date(`${t.dueDate}T${t.dueTime}`).getTime()
        : new Date(t.dueDate).getTime();
      const diff = dueDateTime - now;
      return diff > 0 && diff <= fiveMinutesMs;
    });

    if (pendingTaskAlarms.length > 0) {
      const alarmKey = "taskhub_task_alarms_shown";
      const lastShown = parseInt(localStorage.getItem(alarmKey) || "0", 10);
      if (now - lastShown > fiveMinutesMs) {
        const alarmMessage =
          pendingTaskAlarms.length === 1
            ? `A tarefa "${pendingTaskAlarms[0].title}" vence em menos de 5 minutos!`
            : `${pendingTaskAlarms.length} tarefas vencem em menos de 5 minutos.`;
        showDesktopNotification("Aviso de Tarefas", alarmMessage);
        localStorage.setItem(alarmKey, String(now));
      }
    }
  }, [data.tasks, data.preferences.notifications, user]);

  // Agendador local: só roda no app Windows e somente com o app aberto.
  // Se o computador estiver desligado ou o app fechado no horário, não há
  // recuperação posterior (sem catch-up).
  React.useEffect(() => {
    if (!userId || !isRealAutomationAvailable()) return;

    const runGuard = loadAutomationRunGuard();
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;

      const now = new Date();
      const pad = (value: number) => String(value).padStart(2, "0");
      const timeLabel = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const dateLabel = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate(),
      )}`;

      for (const automation of data.automations) {
        if (!automation.enabled) continue;
        if (!automation.permissions.includes("execute")) continue;
        if (automation.schedule?.dateTime !== timeLabel) continue;

        const runKey = `${automation.id}:${dateLabel}:${timeLabel}`;
        if (runGuard[runKey]) continue;

        runGuard[runKey] = Date.now();
        saveAutomationRunGuard(runGuard);

        void executeAutomation(automation.id).catch((error) => {
          console.error(
            `[TaskHub] Falha ao executar a automação agendada "${automation.name}":`,
            error,
          );
        });
      }
    };

    tick();
    const timer = window.setInterval(tick, 20000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [data.automations, executeAutomation, userId]);

  // Notificação de tarefas atrasadas ao iniciar o PC (quando o app abre)
  React.useEffect(() => {
    if (!user || !data.preferences.notifications) return;

    const overdueTasks = data.tasks.filter(
      (t) => t.status === "atrasada",
    );

    if (overdueTasks.length === 0) return;

    const taskNames = overdueTasks.map((t) => t.title).join(", ");
    const message =
      overdueTasks.length === 1
        ? `Tarefa "${taskNames}" está atrasada.`
        : `${overdueTasks.length} tarefas estão atrasadas: ${taskNames}.`;

    showDesktopNotification("Tarefas Atrasadas", message);
  }, [data.tasks, data.preferences.notifications, user]);

  // Android (APK): agenda lembretes nativos nos horários de vencimento
  React.useEffect(() => {
    if (!isAndroidNative() || !user || !data.preferences.notifications) return;
    void scheduleTaskReminders(data.tasks);
  }, [data.tasks, data.preferences.notifications, user]);

  // Dispositivos
  const addDevice = React.useCallback(
    (deviceInput: Omit<Device, "id" | "lastConnected">): Device => {
      const now = new Date().toISOString();
      const newDevice: Device = {
        ...deviceInput,
        id: generateId("dev"),
        lastConnected: now,
      };
      updateAndPersist((prev) => ({
        ...prev,
        devices:
          newDevice.type === "master"
            ? [
                newDevice,
                ...prev.devices.map((d) => ({
                  ...d,
                  type: "secondary" as const,
                })),
              ]
            : [...prev.devices, newDevice],
      }));
      return newDevice;
    },
    [updateAndPersist],
  );

  const setMasterDevice = React.useCallback(
    (id: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        devices: prev.devices.map((d) => ({
          ...d,
          type: d.id === id ? "master" : "secondary",
        })),
      }));
    },
    [updateAndPersist],
  );

  const toggleDeviceConnection = React.useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      updateAndPersist((prev) => ({
        ...prev,
        devices: prev.devices.map((d) =>
          d.id === id
            ? {
                ...d,
                connected: !d.connected,
                isActive: !d.connected,
                lastConnected: !d.connected ? now : d.lastConnected,
              }
            : d,
        ),
      }));
    },
    [updateAndPersist],
  );

  const removeDevice = React.useCallback(
    (id: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        devices: prev.devices.filter((d) => d.id !== id),
      }));
    },
    [updateAndPersist],
  );

  // Preferências e Sincronização
  const updatePreferences = React.useCallback(
    (updates: Partial<UserPreferences>) => {
      updateAndPersist((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...updates },
      }));
    },
    [updateAndPersist],
  );

  const triggerSync = React.useCallback((): SyncLogEntry => {
    const now = new Date().toISOString();
    const onlineCount = data.devices.filter((d) => d.connected).length;
    const entry: SyncLogEntry = {
      id: generateId("syn"),
      timestamp: now,
      status: onlineCount > 0 ? "success" : "warning",
      summary:
        onlineCount > 0
          ? `${data.tasks.length} tarefas e ${data.automations.length} automações sincronizadas (${onlineCount} dispositivo(s) online).`
          : "Sincronização salva localmente (nenhum dispositivo remoto online).",
    };
    updateAndPersist((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, lastSyncAt: now },
      syncHistory: [entry, ...prev.syncHistory].slice(0, 15),
    }));
    return entry;
  }, [
    data.automations.length,
    data.devices,
    data.tasks.length,
    updateAndPersist,
  ]);

  const exportUserData = React.useCallback((): string => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "TaskHub",
      user: user ? { id: user.id, name: user.name, email: user.email } : null,
      tasks: data.tasks,
      automations: data.automations,
      devices: data.devices,
      preferences: data.preferences,
    };
    return JSON.stringify(payload, null, 2);
  }, [data, user]);

  return (
    <DataContext.Provider
      value={{
        tasks: data.tasks,
        automations: data.automations,
        devices: data.devices,
        preferences: data.preferences,
        syncHistory: data.syncHistory,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskStatus,
        addAutomation,
        updateAutomation,
        deleteAutomation,
        toggleAutomation,
        executeAutomation,
        addDevice,
        setMasterDevice,
        toggleDeviceConnection,
        removeDevice,
        updatePreferences,
        triggerSync,
        exportUserData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = React.useContext(DataContext);
  if (!ctx) {
    throw new Error("useData deve ser usado dentro de DataProvider");
  }
  return ctx;
}
