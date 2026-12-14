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
import { getTaskDueTimestamp, isTaskOverdue } from "../utils/date";
import {
  generateId,
  safeJsonParse,
  validateAutomationPath,
} from "../utils/security";
import { isSupabaseConfigured } from "../services/supabase";
import {
  flushPendingCloudSaves,
  loadUserData,
  queueUserDataSave,
  subscribeUserDataChanges,
  type CloudSnapshot,
} from "../services/cloudStore";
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
  triggerSync: () => Promise<SyncLogEntry>;
  exportUserData: () => string;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  language: "pt-BR",
  timezone: "America/Sao_Paulo",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "24h",
  notifications: true,
  autoSync: true,
  syncIntervalMinutes: 1,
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

function fromCloudSnapshot(snapshot: CloudSnapshot): PersistedUserData {
  return {
    tasks: normalizeTaskOverdueStatus(snapshot.tasks),
    automations: snapshot.automations,
    devices: snapshot.devices,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(snapshot.preferences || {}),
    },
    syncHistory: snapshot.syncHistory,
  };
}

function toCloudSnapshot(data: PersistedUserData): CloudSnapshot {
  return {
    tasks: data.tasks,
    automations: data.automations,
    devices: data.devices,
    preferences: data.preferences,
    syncHistory: data.syncHistory,
  };
}

function normalizeTaskOverdueStatus(tasks: Task[]): Task[] {
  return tasks.map((task) => {
    if (task.status === "concluida" || task.status === "cancelada") {
      return task;
    }

    const overdue = Boolean(
      task.dueDate && isTaskOverdue(task.dueDate, task.dueTime),
    );

    // Promove para atrasada quando o prazo passou…
    if (overdue && task.status !== "atrasada") {
      return { ...task, status: "atrasada" };
    }
    // …e volta para pendente se o prazo foi remarcado para o futuro.
    if (!overdue && task.status === "atrasada") {
      return { ...task, status: "pendente" };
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
const TASK_ALARM_GUARD_KEY = "taskhub_task_alarms_v2";
const TASK_ALARM_GUARD_TTL_MS = 24 * 60 * 60 * 1000;

function loadGuard(key: string, ttlMs: number): Record<string, number> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const now = Date.now();
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
      ([, value]) =>
        typeof value === "number" &&
        Number.isFinite(value) &&
        now - value < ttlMs,
    );
    return Object.fromEntries(entries) as Record<string, number>;
  } catch {
    return {};
  }
}

function saveGuard(
  key: string,
  guard: Record<string, number>,
  ttlMs: number,
): void {
  try {
    const cutoff = Date.now() - ttlMs;
    for (const k of Object.keys(guard)) {
      if (guard[k] < cutoff) delete guard[k];
    }
    localStorage.setItem(key, JSON.stringify(guard));
  } catch {
    // localStorage indisponível ou sem quota: o guard fica só em memória.
  }
}

function loadAutomationRunGuard(): Record<string, number> {
  return loadGuard(AUTOMATION_RUN_GUARD_KEY, AUTOMATION_RUN_GUARD_TTL_MS);
}

function saveAutomationRunGuard(guard: Record<string, number>): void {
  saveGuard(AUTOMATION_RUN_GUARD_KEY, guard, AUTOMATION_RUN_GUARD_TTL_MS);
}

function loadTaskAlarmGuard(): Record<string, number> {
  return loadGuard(TASK_ALARM_GUARD_KEY, TASK_ALARM_GUARD_TTL_MS);
}

function saveTaskAlarmGuard(guard: Record<string, number>): void {
  saveGuard(TASK_ALARM_GUARD_KEY, guard, TASK_ALARM_GUARD_TTL_MS);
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
  const localMutationVersionRef = React.useRef(0);
  // Usuário cujos dados já foram carregados (evita interagir antes da nuvem
  // responder e sobrescrever dados remotos com um snapshot vazio).
  const [loadedUserId, setLoadedUserId] = React.useState<string | null>(null);

  // Carrega dados do usuário autenticado (Supabase ou cache local)
  React.useEffect(() => {
    if (!userId) {
      setData(createEmptyData());
      setLoadedUserId(null);
      return;
    }

    let active = true;
    const localKey = `taskhub_data_v2_${userId}`;

    const loadLocal = () => {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(localKey);
      } catch {
        raw = null;
      }
      const parsed = safeJsonParse<PersistedUserData>(
        raw,
        isValidPersistedData,
      );

      if (parsed) {
        localMutationVersionRef.current = 0;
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
        localMutationVersionRef.current = 0;
        const empty = createEmptyData();
        try {
          localStorage.setItem(localKey, JSON.stringify(empty));
        } catch {
          // Sem localStorage: segue apenas em memória.
        }
        setData(empty);
      }
      setLoadedUserId(userId);
    };

    if (isSupabaseConfigured) {
      // Se a nuvem demorar demais (rede lenta/offline sem rejeição), usa o
      // cache local para o app não ficar preso no carregamento.
      let settled = false;
      const fallbackTimer = window.setTimeout(() => {
        if (!active || settled) return;
        settled = true;
        loadLocal();
      }, 8000);

      loadUserData(userId)
        .then((snapshot) => {
          if (!active || settled) return;
          settled = true;
          window.clearTimeout(fallbackTimer);
          if (!snapshot) {
            loadLocal();
            return;
          }
          localMutationVersionRef.current = 0;
          const nextData = fromCloudSnapshot(snapshot);
          setData(nextData);
          try {
            localStorage.setItem(localKey, JSON.stringify(nextData));
          } catch {
            // O cache é opcional; os dados do Supabase continuam disponíveis.
          }
          setLoadedUserId(userId);
        })
        .catch((error: unknown) => {
          console.error("Falha ao carregar dados da nuvem:", error);
          if (!active || settled) return;
          settled = true;
          window.clearTimeout(fallbackTimer);
          loadLocal();
        });

      return () => {
        active = false;
        window.clearTimeout(fallbackTimer);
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
        localMutationVersionRef.current += 1;
        if (storageKey) {
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            // Quota/armazenamento indisponível: mantém os dados em memória.
          }
        }
        if (isSupabaseConfigured && userId) {
          void queueUserDataSave(
            userId,
            toCloudSnapshot(next),
            toCloudSnapshot(prev),
          );
        }
        return next;
      });
    },
    [storageKey, userId],
  );

  // Cross-device sync: Realtime is the fast path; focus/online events and the
  // user's configured interval recover changes after sleep or lost sockets.
  React.useEffect(() => {
    if (
      !isSupabaseConfigured ||
      !userId ||
      loadedUserId !== userId ||
      !data.preferences.autoSync
    ) {
      return;
    }

    let active = true;
    let debounceTimer = 0;
    let lastRefreshAt = 0;

    const refreshFromCloud = async (force = false) => {
      if (!active || (!force && Date.now() - lastRefreshAt < 5_000)) return;
      lastRefreshAt = Date.now();

      try {
        await flushPendingCloudSaves();
        if (!active) return;
        const localVersion = localMutationVersionRef.current;
        const snapshot = await loadUserData(userId);
        if (
          !active ||
          !snapshot ||
          localMutationVersionRef.current !== localVersion
        ) {
          return;
        }

        const nextData = fromCloudSnapshot(snapshot);
        setData((current) => {
          if (
            !active ||
            localMutationVersionRef.current !== localVersion
          ) {
            return current;
          }
          try {
            if (storageKey) {
              localStorage.setItem(storageKey, JSON.stringify(nextData));
            }
          } catch {
            // The in-memory state still receives the remote update.
          }
          return nextData;
        });
      } catch (error) {
        console.warn("Não foi possível atualizar dados do Supabase:", error);
      }
    };

    const scheduleRefresh = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void refreshFromCloud();
      }, 350);
    };
    const unsubscribe = subscribeUserDataChanges(userId, scheduleRefresh);
    const pollTimer = window.setInterval(
      () => void refreshFromCloud(),
      60_000,
    );
    const onResume = () => {
      if (document.visibilityState === "visible") {
        void refreshFromCloud();
      }
    };

    window.addEventListener("focus", onResume);
    window.addEventListener("online", onResume);
    document.addEventListener("visibilitychange", onResume);

    return () => {
      active = false;
      window.clearTimeout(debounceTimer);
      window.clearInterval(pollTimer);
      window.removeEventListener("focus", onResume);
      window.removeEventListener("online", onResume);
      document.removeEventListener("visibilitychange", onResume);
      unsubscribe();
    };
  }, [
    data.preferences.autoSync,
    loadedUserId,
    storageKey,
    userId,
  ]);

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
            completedAt:
              t.status === "concluida" ? undefined : new Date().toISOString(),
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

  // Alarme de tarefas com hora marcada: notifica 5 minutos antes do horário.
  // Verifica a cada 30 s para disparar mesmo sem alterações nas tarefas.
  React.useEffect(() => {
    if (!user || !data.preferences.notifications) return;

    const fiveMinutesMs = 5 * 60 * 1000;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;

      const now = Date.now();
      const guard = loadTaskAlarmGuard();

      const upcoming = data.tasks.filter((t) => {
        if (t.status === "concluida" || t.status === "cancelada") return false;
        if (!t.dueDate || !t.dueTime) return false;
        const due = getTaskDueTimestamp(t.dueDate, t.dueTime);
        if (due === null) return false;
        const diff = due - now;
        if (diff <= 0 || diff > fiveMinutesMs) return false;
        return !guard[`${t.id}:${t.dueDate}T${t.dueTime}`];
      });

      if (upcoming.length === 0) return;

      for (const task of upcoming) {
        guard[`${task.id}:${task.dueDate}T${task.dueTime}`] = now;
      }
      saveTaskAlarmGuard(guard);

      const alarmMessage =
        upcoming.length === 1
          ? `A tarefa "${upcoming[0].title}" vence em menos de 5 minutos!`
          : `${upcoming.length} tarefas vencem em menos de 5 minutos.`;
      showDesktopNotification("Aviso de Tarefas", alarmMessage);
    };

    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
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

  // Notificação de tarefas atrasadas ao iniciar o app — e apenas quando o
  // conjunto de tarefas atrasadas muda (evita notificar a cada edição).
  const lastOverdueSignatureRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!user || !data.preferences.notifications) return;

    const overdueTasks = data.tasks.filter((t) => t.status === "atrasada");
    const signature = `${user.id}|${overdueTasks
      .map((t) => `${t.id}:${t.dueDate ?? ""}:${t.dueTime ?? ""}`)
      .sort()
      .join("|")}`;

    if (overdueTasks.length === 0) {
      lastOverdueSignatureRef.current = signature;
      return;
    }
    if (signature === lastOverdueSignatureRef.current) return;
    lastOverdueSignatureRef.current = signature;

    const taskNames = overdueTasks.map((t) => t.title).join(", ");
    const message =
      overdueTasks.length === 1
        ? `Tarefa "${taskNames}" está atrasada.`
        : `${overdueTasks.length} tarefas estão atrasadas: ${taskNames}.`;

    showDesktopNotification("Tarefas Atrasadas", message);
  }, [data.tasks, data.preferences.notifications, user]);

  // Android (APK): agenda lembretes nativos 5 minutos antes do vencimento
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

  const triggerSync = React.useCallback(async (): Promise<SyncLogEntry> => {
    let remoteSnapshot: CloudSnapshot | null = null;
    let remoteSnapshotVersion: number | null = null;
    if (isSupabaseConfigured && userId) {
      try {
        await flushPendingCloudSaves();
        const requestVersion = localMutationVersionRef.current;
        const loadedSnapshot = await loadUserData(userId);
        if (
          loadedSnapshot &&
          requestVersion === localMutationVersionRef.current
        ) {
          remoteSnapshot = loadedSnapshot;
          remoteSnapshotVersion = requestVersion;
        }
      } catch (error) {
        console.warn("Sincronização manual indisponível:", error);
      }
    }

    const now = new Date().toISOString();
    const source = remoteSnapshot
      ? fromCloudSnapshot(remoteSnapshot)
      : data;
    const remoteDataWasLoaded = Boolean(
      remoteSnapshot &&
        remoteSnapshotVersion === localMutationVersionRef.current,
    );
    const entry: SyncLogEntry = {
      id: generateId("syn"),
      timestamp: now,
      status: remoteDataWasLoaded ? "success" : "warning",
      summary:
        remoteDataWasLoaded
          ? `${source.tasks.length} tarefas, ${source.automations.length} automações e ${source.devices.length} dispositivos atualizados pela conta Supabase.`
          : isSupabaseConfigured
            ? "Não foi possível acessar o Supabase. As alterações continuam salvas neste aparelho."
            : "Alterações salvas neste aparelho. Configure o Supabase para sincronizar entre dispositivos.",
    };
    updateAndPersist((prev) => {
      const useRemoteSnapshot = Boolean(
        remoteSnapshot &&
          remoteSnapshotVersion === localMutationVersionRef.current,
      );
      const base = useRemoteSnapshot
        ? fromCloudSnapshot(remoteSnapshot as CloudSnapshot)
        : prev;
      return {
        ...base,
        preferences: { ...base.preferences, lastSyncAt: now },
        syncHistory: [entry, ...base.syncHistory].slice(0, 15),
      };
    });
    return entry;
  }, [data, updateAndPersist, userId]);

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

  // Aguarda o carregamento inicial (nuvem ou cache) antes de renderizar as
  // telas: evita o "flash" de dados vazios e impede que uma alteração feita
  // antes da resposta sobrescreva os dados remotos com um snapshot vazio.
  if (userId && loadedUserId !== userId) {
    return (
      <div className="cv-shell" aria-busy="true">
        <div className="d-flex justify-content-center align-items-center py-5">
          <div className="spinner spinner-lg" aria-label="Carregando dados" />
        </div>
      </div>
    );
  }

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
