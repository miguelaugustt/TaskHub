/**
 * Sincronização de dados com o Supabase.
 *
 * As operações são tolerantes a falhas: erros são registrados no console e o
 * app continua funcionando com o cache local. As gravações são enfileiradas
 * para preservar a ordem das alterações.
 */

import type {
  Automation,
  AutomationPermission,
  Device,
  SyncLogEntry,
  Task,
  UserPreferences,
} from "../types";
import { supabase } from "./supabase";

export interface CloudSnapshot {
  tasks: Task[];
  automations: Automation[];
  devices: Device[];
  preferences: UserPreferences | null;
  syncHistory: SyncLogEntry[];
}

type Row = Record<string, unknown>;

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function mapTask(row: Row): Task {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    description: asString(row.description),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    dueDate: asString(row.due_date),
    dueTime: asString(row.due_time),
    priority: (row.priority as Task["priority"]) ?? "media",
    category: asString(row.category) ?? "Outros",
    status: (row.status as Task["status"]) ?? "pendente",
    notes: asString(row.notes),
    reminder: asString(row.reminder),
    recurrence: (row.recurrence as Task["recurrence"]) ?? undefined,
    completedAt: asString(row.completed_at),
  };
}

function taskToRow(userId: string, task: Task): Row {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.description ?? null,
    due_date: task.dueDate ?? null,
    due_time: task.dueTime ?? null,
    priority: task.priority,
    category: task.category,
    status: task.status,
    notes: task.notes ?? null,
    reminder: task.reminder ?? null,
    recurrence: task.recurrence ?? null,
    completed_at: task.completedAt ?? null,
    created_at: task.createdAt,
  };
}

function mapAutomation(row: Row): Automation {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    description: asString(row.description),
    filePath: String(row.file_path ?? ""),
    enabled: Boolean(row.enabled),
    lastRun: asString(row.last_run),
    nextRun: asString(row.next_run),
    schedule: (row.schedule as Automation["schedule"]) ?? undefined,
    permissions: asArray<AutomationPermission>(row.permissions),
    status: (row.status as Automation["status"]) ?? "disabled",
  };
}

function automationToRow(userId: string, automation: Automation): Row {
  return {
    id: automation.id,
    user_id: userId,
    name: automation.name,
    description: automation.description ?? null,
    file_path: automation.filePath,
    enabled: automation.enabled,
    last_run: automation.lastRun ?? null,
    next_run: automation.nextRun ?? null,
    schedule: automation.schedule ?? null,
    permissions: automation.permissions,
    status: automation.status,
  };
}

function mapDevice(row: Row): Device {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    type: (row.type as Device["type"]) ?? "secondary",
    connected: Boolean(row.connected),
    lastConnected: asString(row.last_connected),
    agentVersion: asString(row.agent_version),
    os: (row.os as Device["os"]) ?? "windows",
    isActive: Boolean(row.is_active),
  };
}

function deviceToRow(userId: string, device: Device): Row {
  return {
    id: device.id,
    user_id: userId,
    name: device.name,
    type: device.type,
    connected: device.connected,
    last_connected: device.lastConnected ?? null,
    agent_version: device.agentVersion ?? null,
    os: device.os,
    is_active: device.isActive,
  };
}

function mapPreferences(row: Row): UserPreferences {
  return {
    language: (row.language as UserPreferences["language"]) ?? "pt-BR",
    timezone: asString(row.timezone) ?? "America/Sao_Paulo",
    dateFormat:
      (row.date_format as UserPreferences["dateFormat"]) ?? "dd/MM/yyyy",
    timeFormat: (row.time_format as UserPreferences["timeFormat"]) ?? "24h",
    notifications: Boolean(row.notifications),
    autoSync: Boolean(row.auto_sync),
    syncIntervalMinutes: Number(row.sync_interval_minutes ?? 1),
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    lastSyncAt: asString(row.last_sync_at),
  };
}

function preferencesToRow(
  userId: string,
  preferences: UserPreferences,
): Row {
  return {
    user_id: userId,
    language: preferences.language,
    timezone: preferences.timezone,
    date_format: preferences.dateFormat,
    time_format: preferences.timeFormat,
    notifications: preferences.notifications,
    auto_sync: preferences.autoSync,
    sync_interval_minutes: preferences.syncIntervalMinutes,
    two_factor_enabled: preferences.twoFactorEnabled,
    last_sync_at: preferences.lastSyncAt ?? null,
  };
}

function mapSyncLog(row: Row): SyncLogEntry {
  return {
    id: String(row.id),
    timestamp: String(row.timestamp ?? new Date().toISOString()),
    status: (row.status as SyncLogEntry["status"]) ?? "warning",
    summary: String(row.summary ?? ""),
  };
}

function syncLogToRow(userId: string, entry: SyncLogEntry): Row {
  return {
    id: entry.id,
    user_id: userId,
    timestamp: entry.timestamp,
    status: entry.status,
    summary: entry.summary,
  };
}

export async function loadUserData(
  userId: string,
): Promise<CloudSnapshot | null> {
  const db = supabase;
  if (!db) return null;

  const [tasks, automations, devices, preferences, syncLogs] =
    await Promise.all([
      db
        .from("tasks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      db
        .from("automations")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      db
        .from("devices")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
      db
        .from("user_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      db
        .from("sync_logs")
        .select("*")
        .eq("user_id", userId)
        .order("timestamp", { ascending: false })
        .limit(15),
    ]);

  const firstError = [
    tasks.error,
    automations.error,
    devices.error,
    preferences.error,
    syncLogs.error,
  ].find(Boolean);

  if (firstError) {
    console.error(
      "Não foi possível carregar dados do Supabase:",
      firstError.message,
    );
    return null;
  }

  return {
    tasks: (tasks.data ?? []).map((row) => mapTask(row as Row)),
    automations: (automations.data ?? []).map((row) =>
      mapAutomation(row as Row),
    ),
    devices: (devices.data ?? []).map((row) => mapDevice(row as Row)),
    preferences: preferences.data
      ? mapPreferences(preferences.data as Row)
      : null,
    syncHistory: (syncLogs.data ?? []).map((row) => mapSyncLog(row as Row)),
  };
}

let saveChain: Promise<void> = Promise.resolve();

/**
 * Persiste apenas as linhas alteradas. Um snapshot completo por dispositivo
 * podia apagar alterações recentes feitas em outro dispositivo.
 */
export function queueUserDataSave(
  userId: string,
  nextData: CloudSnapshot,
  previousData: CloudSnapshot,
): Promise<void> {
  if (!supabase) return Promise.resolve();
  const nextSnapshot = JSON.parse(JSON.stringify(nextData)) as CloudSnapshot;
  const previousSnapshot = JSON.parse(
    JSON.stringify(previousData),
  ) as CloudSnapshot;
  saveChain = saveChain
    .catch(() => undefined)
    .then(() => saveUserData(userId, previousSnapshot, nextSnapshot))
    .catch((error: unknown) => {
      console.error("Não foi possível salvar dados no Supabase:", error);
    });
  return saveChain;
}

export function flushPendingCloudSaves(): Promise<void> {
  return saveChain;
}

export function subscribeUserDataChanges(
  userId: string,
  onChange: () => void,
): () => void {
  const db = supabase;
  if (!db) return () => undefined;

  const channel = db
    .channel(`taskhub-sync:${userId}`)
    // user_preferences is written last for each local save, so it acts as a
    // commit signal after the related collection rows have been persisted.
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_preferences",
        filter: `user_id=eq.${userId}`,
      },
      onChange,
    )
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn("Canal de sincronização TaskHub indisponível:", status);
      }
    });

  return () => {
    void db.removeChannel(channel);
  };
}

async function saveUserData(
  userId: string,
  previous: CloudSnapshot,
  next: CloudSnapshot,
): Promise<void> {
  await Promise.all([
    syncChangedCollection(
      "tasks",
      userId,
      previous.tasks,
      next.tasks,
      (task) => taskToRow(userId, task),
    ),
    syncChangedCollection(
      "automations",
      userId,
      previous.automations,
      next.automations,
      (automation) => automationToRow(userId, automation),
    ),
    syncChangedCollection(
      "devices",
      userId,
      previous.devices,
      next.devices,
      (device) => deviceToRow(userId, device),
    ),
    syncChangedCollection(
      "sync_logs",
      userId,
      previous.syncHistory,
      next.syncHistory,
      (entry) => syncLogToRow(userId, entry),
    ),
  ]);
  // This final write triggers the other logged-in clients to pull a consistent
  // snapshot after all changed records from this save have finished.
  await savePreferences(userId, next.preferences);
}

async function syncChangedCollection<T extends { id: string }>(
  table: string,
  userId: string,
  previous: T[],
  next: T[],
  serialize: (item: T) => Row,
): Promise<void> {
  const db = supabase;
  if (!db) return;

  const previousById = new Map(previous.map((item) => [item.id, item]));
  const nextById = new Map(next.map((item) => [item.id, item]));
  const changedRows = next
    .filter((item) => {
      const oldItem = previousById.get(item.id);
      return !oldItem || JSON.stringify(oldItem) !== JSON.stringify(item);
    })
    .map(serialize);

  if (changedRows.length > 0) {
    const { error } = await db
      .from(table)
      .upsert(changedRows, { onConflict: "id" });
    if (error) {
      throw new Error(`[${table}] ${error.message}`);
    }
  }

  const removedIds = previous
    .filter((item) => !nextById.has(item.id))
    .map((item) => item.id);
  if (removedIds.length === 0) return;

  const { error: deleteError } = await db
    .from(table)
    .delete()
    .eq("user_id", userId)
    .in("id", removedIds);
  if (deleteError) {
    throw new Error(`[${table}] ${deleteError.message}`);
  }
}

async function savePreferences(
  userId: string,
  preferences: UserPreferences | null,
): Promise<void> {
  const db = supabase;
  if (!db) return;

  const { error } = await db
    .from("user_preferences")
    .upsert(preferencesToRow(userId, preferences ?? defaultPreferences()), {
      onConflict: "user_id",
    });
  if (error) {
    throw new Error(`[user_preferences] ${error.message}`);
  }
}

function defaultPreferences(): UserPreferences {
  return {
    language: "pt-BR",
    timezone: "America/Sao_Paulo",
    dateFormat: "dd/MM/yyyy",
    timeFormat: "24h",
    notifications: true,
    autoSync: true,
    syncIntervalMinutes: 1,
    twoFactorEnabled: false,
  };
}
