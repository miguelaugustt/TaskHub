/** Mapeamento e transporte de alterações por conta. */
import type {
  Automation,
  AutomationPermission,
  Device,
  SyncLogEntry,
  Task,
  UserPreferences,
} from "../types";
import type { SupabaseClient } from "@supabase/supabase-js";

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

function preferencesToRow(userId: string, preferences: UserPreferences): Row {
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

const tables = [
  "tasks",
  "automations",
  "devices",
  "sync_logs",
  "user_preferences",
] as const;
type Table = (typeof tables)[number];
type Entity = Task | Automation | Device | SyncLogEntry | UserPreferences;
export interface Change {
  table: Table;
  id: string;
  kind: "create" | "patch" | "delete";
  fields: Row;
}

function rows(snapshot: CloudSnapshot, table: Table): Entity[] {
  if (table === "user_preferences")
    return snapshot.preferences ? [snapshot.preferences] : [];
  return table === "sync_logs" ? snapshot.syncHistory : snapshot[table];
}

function serialize(table: Table, user: string, item: Entity): Row {
  switch (table) {
    case "tasks":
      return taskToRow(user, item as Task);
    case "automations":
      return automationToRow(user, item as Automation);
    case "devices":
      return deviceToRow(user, item as Device);
    case "sync_logs":
      return syncLogToRow(user, item as SyncLogEntry);
    case "user_preferences":
      return preferencesToRow(user, item as UserPreferences);
  }
}

function replaceRows(
  snapshot: CloudSnapshot,
  table: Table,
  items: Row[],
): CloudSnapshot {
  switch (table) {
    case "tasks":
      return {
        ...snapshot,
        tasks: items
          .map(mapTask)
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
      };
    case "automations":
      return { ...snapshot, automations: items.map(mapAutomation) };
    case "devices":
      return { ...snapshot, devices: items.map(mapDevice) };
    case "sync_logs":
      return {
        ...snapshot,
        syncHistory: items
          .map(mapSyncLog)
          .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
          .slice(0, 15),
      };
    case "user_preferences":
      return {
        ...snapshot,
        preferences: items.length ? mapPreferences(items[0]) : null,
      };
  }
}

export function diff(
  user: string,
  before: CloudSnapshot,
  after: CloudSnapshot,
): Change[] {
  const result: Change[] = [];
  for (const table of tables) {
    const idOf = (item: Entity) => ("id" in item ? item.id : user);
    if (
      table !== "user_preferences" &&
      rows(before, table) === rows(after, table)
    )
      continue;
    const old = new Map(rows(before, table).map((item) => [idOf(item), item]));
    for (const item of rows(after, table)) {
      const id = idOf(item);
      const previous = old.get(id);
      old.delete(id);
      if (item === previous) continue;
      const fields = serialize(table, user, item);
      if (previous) {
        const prior = serialize(table, user, previous);
        for (const key of Object.keys(fields)) {
          if (JSON.stringify(fields[key]) === JSON.stringify(prior[key]))
            delete fields[key];
        }
      }
      if (Object.keys(fields).length)
        result.push({ table, id, kind: previous ? "patch" : "create", fields });
    }
    for (const id of old.keys())
      result.push({ table, id, kind: "delete", fields: {} });
  }
  return result;
}

export function overlay(
  user: string,
  base: CloudSnapshot,
  changes: Change[],
): CloudSnapshot {
  let snapshot = base;
  for (const table of tables) {
    const relevant = changes.filter((change) => change.table === table);
    if (!relevant.length) continue;
    const items = new Map(
      rows(base, table).map((item) => [
        "id" in item ? item.id : user,
        serialize(table, user, item),
      ]),
    );
    for (const { kind, id, fields } of relevant) {
      if (kind === "delete") items.delete(id);
      else if (
        kind === "create" ||
        items.has(id) ||
        table === "user_preferences"
      ) {
        items.set(id, { ...items.get(id), ...fields });
      }
    }
    snapshot = replaceRows(snapshot, table, [...items.values()]);
  }
  return snapshot;
}

export type SyncMode = "checking" | "incremental" | "legacy";
export interface Replica {
  snapshot: CloudSnapshot;
  cursor: number | null;
  lastSuccess?: string;
}
interface Revision {
  revision: number;
  collection: Table;
  record_id: string;
}
const PAGE = 100;
const missingFeed = (code: string) => code === "PGRST205" || code === "42P01";

export class CloudTransport {
  mode: SyncMode = "checking";
  requests = 0;
  received = 0;
  constructor(
    private db: SupabaseClient,
    private user: string,
    private signal: AbortSignal,
  ) {}

  private requestSignal() {
    return typeof AbortSignal.any === "function" &&
      typeof AbortSignal.timeout === "function"
      ? AbortSignal.any([this.signal, AbortSignal.timeout(30000)])
      : this.signal;
  }

  private async read<T>(
    query: PromiseLike<{
      data: T | null;
      error: { code: string; message: string } | null;
    }>,
  ): Promise<T> {
    this.signal.throwIfAborted();
    this.requests++;
    const result = await query;
    if (result.error) throw result.error;
    if (result.data === null) throw new Error("Resposta vazia");
    this.received += new TextEncoder().encode(
      JSON.stringify(result.data),
    ).length;
    return result.data;
  }

  async send(changes: Change[]) {
    if (changes.length && this.mode === "checking") {
      try {
        await this.revisions(null);
        this.mode = "incremental";
      } catch (error) {
        if (!missingFeed((error as { code: string }).code)) throw error;
        this.mode = "legacy";
      }
    }
    for (const { table, id, kind, fields } of changes) {
      this.signal.throwIfAborted();
      const db = this.db.from(table);
      const query =
        table === "user_preferences"
          ? db.upsert(
              { ...fields, user_id: this.user },
              { onConflict: "user_id" },
            )
          : kind === "create"
            ? db.upsert(
                { ...fields, id, user_id: this.user },
                { onConflict: "id", ignoreDuplicates: true },
              )
            : (kind === "delete" ? db.delete() : db.update(fields))
                .eq("user_id", this.user)
                .eq("id", id);
      this.requests++;
      const { error } = await query.abortSignal(this.requestSignal());
      if (error) throw error;
    }
    // Clientes 1.1 observam a linha de preferências.
    if (
      this.mode === "legacy" &&
      changes.length &&
      !changes.some((c) => c.table === "user_preferences")
    ) {
      this.requests++;
      const { error } = await this.db
        .from("user_preferences")
        .upsert(
          { user_id: this.user, last_sync_at: new Date().toISOString() },
          { onConflict: "user_id" },
        )
        .abortSignal(this.requestSignal());
      if (error) throw error;
    }
  }

  private async page(table: Table, ids?: string[]) {
    const result: Row[] = [];
    for (;;) {
      let query = this.db.from(table).select("*").eq("user_id", this.user);
      if (table === "sync_logs")
        query = query
          .order("timestamp", { ascending: false })
          .order("id")
          .limit(15);
      else if (table !== "user_preferences") {
        query = query.order("id").limit(PAGE);
        if (ids) query = query.in("id", ids);
        if (result.length) query = query.gt("id", result[result.length - 1].id);
      }
      const batch = await this.read(query.abortSignal(this.requestSignal()));
      result.push(...batch);
      if (batch.length < PAGE || ids) return result;
    }
  }

  private async full(cursor: number | null): Promise<Replica> {
    const batches = await Promise.all(tables.map((t) => this.page(t)));
    let snapshot: CloudSnapshot = {
      tasks: [],
      automations: [],
      devices: [],
      preferences: null,
      syncHistory: [],
    };
    tables.forEach((table, i) => {
      snapshot = replaceRows(snapshot, table, batches[i]);
    });
    return { snapshot, cursor };
  }

  private async revisions(cursor: number | null): Promise<Revision[]> {
    let query = this.db
      .from("taskhub_changes")
      .select("revision,collection,record_id")
      .eq("user_id", this.user);
    query =
      cursor === null
        ? query.order("revision", { ascending: false }).limit(1)
        : query.gt("revision", cursor).order("revision").limit(PAGE);
    return (await this.read(
      query.abortSignal(this.requestSignal()),
    )) as Revision[];
  }

  async pull(base: Replica): Promise<Replica> {
    if (this.mode === "legacy") return this.full(null);
    let { cursor, snapshot } = base;
    for (;;) {
      let events: Revision[];
      try {
        events = await this.revisions(cursor);
        this.mode = "incremental";
      } catch (error) {
        if (!missingFeed((error as { code: string }).code)) throw error;
        this.mode = "legacy";
        return this.full(null);
      }
      if (
        cursor === null ||
        (events.length && events[0].revision !== cursor + 1)
      ) {
        // Marca anterior à leitura para capturar escritas durante a paginação.
        const head = cursor === null ? events : await this.revisions(null);
        ({ cursor, snapshot } = await this.full(head[0]?.revision ?? 0));
        continue;
      }
      if (!events.length) return { cursor, snapshot };
      for (const table of tables) {
        const ids = [
          ...new Set(
            events
              .filter((ev) => ev.collection === table)
              .map((ev) => ev.record_id),
          ),
        ];
        if (!ids.length) continue;
        const changed = await this.page(table, ids);
        if (table === "user_preferences" || table === "sync_logs") {
          snapshot = replaceRows(snapshot, table, changed);
        } else {
          const untouched = rows(snapshot, table)
            .filter((item) => "id" in item && !ids.includes(item.id))
            .map((item) => serialize(table, this.user, item));
          snapshot = replaceRows(snapshot, table, [...untouched, ...changed]);
        }
      }
      cursor = events[events.length - 1].revision;
      if (events.length < PAGE) return { cursor, snapshot };
    }
  }

  subscribe(onChange: () => void, onConnection: (connected: boolean) => void) {
    const incremental = this.mode === "incremental";
    const channel = this.db
      .channel("taskhub-sync:" + this.user)
      .on(
        "postgres_changes",
        {
          event: incremental ? ("INSERT" as const) : ("*" as const),
          schema: "public",
          table: incremental ? "taskhub_changes" : "user_preferences",
          filter: "user_id=eq." + this.user,
        },
        onChange,
      )
      .subscribe((status) => onConnection(status === "SUBSCRIBED"));
    return () => {
      void this.db.removeChannel(channel);
    };
  }
}
