import { Capacitor } from "@capacitor/core";
import type { Task } from "../types";

/**
 * Integração nativa (Android/Capacitor).
 *
 * Todas as funções são seguras no navegador e no Electron:
 * usam import dinâmico e só agem quando `Capacitor.isNativePlatform()` é true.
 */

const STATUS_BG_LIGHT = "#F7F8FC";
const STATUS_BG_DARK = "#101116";
const NOTIFICATION_CHANNEL_ID = "taskhub-reminders";
/** Mesmo aviso antecipado do app web/Windows: 5 minutos antes do vencimento. */
const REMINDER_LEAD_MS = 5 * 60 * 1000;

export function isNativeMobile(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

export function isAndroidNative(): boolean {
  return isNativeMobile() && Capacitor.getPlatform() === "android";
}

/** Esconde o splash nativo e prepara a status bar. */
export async function initNativeShell(): Promise<void> {
  if (!isNativeMobile()) return;
  try {
    const { SplashScreen } = await import("@capacitor/splash-screen");
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // Plugin indisponível: segue sem splash.
  }
}

/** Mantém a status bar alinhada ao tema do app. */
export async function syncStatusBarTheme(isDark: boolean): Promise<void> {
  if (!isNativeMobile()) return;
  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    // Style.Dark means dark status-bar icons; Style.Light means light icons.
    await StatusBar.setStyle({ style: isDark ? Style.Light : Style.Dark });
    await StatusBar.setBackgroundColor({
      color: isDark ? STATUS_BG_DARK : STATUS_BG_LIGHT,
    });
  } catch {
    // StatusBar opcional.
  }
}

/** Solicita permissão de notificações (Android 13+ / web). */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNativeMobile()) {
    if (typeof Notification === "undefined") return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    try {
      return (await Notification.requestPermission()) === "granted";
    } catch {
      return false;
    }
  }

  try {
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");
    const current = await LocalNotifications.checkPermissions();
    if (current.display === "granted") return true;
    const requested = await LocalNotifications.requestPermissions();
    return requested.display === "granted";
  } catch {
    return false;
  }
}

/** Cria o canal de notificações (obrigatório no Android 8+). */
async function ensureNotificationChannel(): Promise<void> {
  try {
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");
    await LocalNotifications.createChannel({
      id: NOTIFICATION_CHANNEL_ID,
      name: "Lembretes de tarefas",
      description: "Avisos de tarefas do TaskHub",
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Canal já existe ou plugin indisponível.
  }
}

/** Notificação nativa imediata. Retorna true se foi entregue. */
export async function notifyNative(
  title: string,
  body: string,
): Promise<boolean> {
  if (!isNativeMobile()) return false;
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return false;
    await ensureNotificationChannel();
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Math.random() * 2147483000) + 1,
          title,
          body,
          channelId: NOTIFICATION_CHANNEL_ID,
          smallIcon: "ic_stat_taskhub",
          iconColor: "#4355ED",
          isExactNotification: false,
          schedule: { at: new Date(Date.now() + 1_000) },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

function taskNotificationId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 2147483000) + 1;
}

/**
 * Verifica se o sistema permite alarmes exatos (Android 12+ exige permissão
 * especial). Não abre a tela de configurações: se negada, o lembrete é
 * agendado como inexato, sem interromper o usuário.
 */
async function exactAlarmsAllowed(): Promise<boolean> {
  try {
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");
    const status = await LocalNotifications.checkExactNotificationSetting();
    return status.exact_alarm === "granted";
  } catch {
    return false;
  }
}

/**
 * Reagenda lembretes para tarefas com vencimento futuro (30 dias).
 * Cada lembrete dispara 5 minutos antes do horário, igual ao app web/Windows.
 * Cancela os lembretes anteriores para evitar duplicidade.
 */
let reminders = Promise.resolve();
export function scheduleTaskReminders(tasks: Task[]): Promise<void> {
  // Uma sessão anterior não pode terminar de agendar após o logout.
  reminders = reminders.then(() => replaceReminders(tasks));
  return reminders;
}

async function replaceReminders(tasks: Task[]): Promise<void> {
  if (!isNativeMobile()) return;
  try {
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((item) => ({ id: item.id })),
      });
    }

    if (!tasks.length || !(await requestNotificationPermission())) return;
    await ensureNotificationChannel();
    const now = Date.now();
    const horizon = now + 30 * 24 * 60 * 60 * 1000;
    const exactAllowed = await exactAlarmsAllowed();

    const notifications = tasks
      .filter(
        (task) => task.status !== "concluida" && task.status !== "cancelada",
      )
      .filter((task) => Boolean(task.dueDate))
      .map((task) => {
        const time = task.dueTime ? task.dueTime : "09:00";
        const due = new Date(`${task.dueDate}T${time}`).getTime();
        return { task, when: due - REMINDER_LEAD_MS };
      })
      .filter(
        ({ when }) =>
          Number.isFinite(when) && when > now + 60_000 && when <= horizon,
      )
      .sort((a, b) => a.when - b.when)
      .slice(0, 50)
      .map(({ task, when }) => ({
        id: taskNotificationId(task.id),
        title: "TaskHub — tarefa chegando",
        body: task.title,
        channelId: NOTIFICATION_CHANNEL_ID,
        smallIcon: "ic_stat_taskhub",
        iconColor: "#4355ED",
        isExactNotification: exactAllowed,
        schedule: { at: new Date(when), allowWhileIdle: true },
      }));

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (error) {
    console.warn("[TaskHub] Não foi possível agendar lembretes:", error);
  }
}
