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
import { isDateOverdue } from "../utils/date";
import {
  generateId,
  safeJsonParse,
  validateAutomationPath,
} from "../utils/security";
import { isSupabaseConfigured } from "../services/supabase";
import { loadUserData, queueUserDataSave } from "../services/cloudStore";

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
  executeAutomation: (id: string) => { output: string; executedAt: string };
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
      isDateOverdue(task.dueDate)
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
        isDateOverdue(taskInput.dueDate)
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
          const nextDone = t.status !== "concluida";
          const fallbackStatus: TaskStatus =
            t.dueDate && isDateOverdue(t.dueDate) ? "atrasada" : "pendente";
          return {
            ...t,
            status: nextDone ? "concluida" : fallbackStatus,
            completedAt: nextDone ? new Date().toISOString() : undefined,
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
    (id: string): { output: string; executedAt: string } => {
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

      const executedAt = new Date().toISOString();
      updateAndPersist((prev) => ({
        ...prev,
        automations: prev.automations.map((a) =>
          a.id === id ? { ...a, lastRun: executedAt } : a,
        ),
      }));

      return {
        executedAt,
        output: `[TaskHub Agent Sim] Validando permissões (${target.permissions.join(", ")})...\n[TaskHub Agent Sim] Executando ${target.filePath}\n[TaskHub Agent Sim] Processo finalizado com código de saída 0 em 412ms.`,
      };
    },
    [data.automations, updateAndPersist],
  );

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
