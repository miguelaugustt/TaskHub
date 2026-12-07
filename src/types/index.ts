// Tipos principais do TaskHub

export type TaskPriority = "baixa" | "media" | "alta" | "urgente";
export type TaskStatus =
  "pendente" | "em_andamento" | "concluida" | "cancelada" | "atrasada";
export type RecurrenceType =
  "diario" | "semanal" | "mensal" | "anual" | "personalizado";

export interface Task {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  dueDate?: string;
  dueTime?: string;
  priority: TaskPriority;
  category: string;
  status: TaskStatus;
  notes?: string;
  reminder?: string;
  recurrence?: {
    type: RecurrenceType;
    interval?: number;
    days?: number[];
  };
  completedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
  createdAt: string;
}

export type AutomationPermission = "read" | "write" | "execute";

export interface Automation {
  id: string;
  name: string;
  description?: string;
  filePath: string;
  enabled: boolean;
  lastRun?: string;
  nextRun?: string;
  schedule?: {
    type: "once" | "daily" | "weekly" | "monthly" | "custom";
    cron?: string;
    dateTime?: string;
  };
  permissions: AutomationPermission[];
  status: "active" | "disabled" | "error" | "scheduled";
}

export interface Device {
  id: string;
  name: string;
  type: "master" | "secondary";
  connected: boolean;
  lastConnected?: string;
  agentVersion?: string;
  os: "windows" | "android" | "ios" | "linux" | "macos";
  isActive: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  masterDeviceId?: string;
  createdAt: string;
}

export interface UserPreferences {
  language: "pt-BR" | "en-US" | "es-ES";
  timezone: string;
  dateFormat: "dd/MM/yyyy" | "MM/dd/yyyy" | "yyyy-MM-dd";
  timeFormat: "24h" | "12h";
  notifications: boolean;
  autoSync: boolean;
  syncIntervalMinutes: number;
  twoFactorEnabled: boolean;
  lastSyncAt?: string;
}

export interface SyncLogEntry {
  id: string;
  timestamp: string;
  status: "success" | "warning";
  summary: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AppState {
  user: User | null;
  devices: Device[];
  tasks: Task[];
  categories: Category[];
  automations: Automation[];
  isAuthenticated: boolean;
  isLoading: boolean;
}
