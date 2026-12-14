import { Capacitor } from "@capacitor/core";
import type { Task } from "../types";

/**
 * Integração nativa (Android/Capacitor).
 *
 * Todas as funções são seguras no navegador e no Electron:
 * usam import dinâmico e só agem quando `Capacitor.isNativePlatform()` é true.
 */

const STATUS_BG_LIGHT = "#FAF7F2";
const STATUS_BG_DARK = "#161412";
const NOTIFICATION_CHANNEL_ID = "taskhub-reminders";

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
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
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
    const { LocalNotifications } = await import("@capacitor/local-notifications");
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
    const { LocalNotifications } = await import("@capacitor/local-notifications");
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
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Math.random() * 2147483000) + 1,
          title,
          body,
          channelId: NOTIFICATION_CHANNEL_ID,
          smallIcon: "ic_stat_taskhub",
          iconColor: "#235347",
          schedule: { at: new Date(Date.now() + 300) },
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
 * Reagenda lembretes para tarefas com vencimento futuro (30 dias).
 * Cancela os lembretes anteriores para evitar duplicidade.
 */
export async function scheduleTaskReminders(tasks: Task[]): Promise<void> {
  if (!isNativeMobile()) return;
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return;

    await ensureNotificationChannel();
    const { LocalNotifications } = await import("@capacitor/local-notifications");

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((item) => ({ id: item.id })),
      });
    }

    const now = Date.now();
    const horizon = now + 30 * 24 * 60 * 60 * 1000;

    const notifications = tasks
      .filter((task) => task.status !== "concluida" && task.status !== "cancelada")
      .filter((task) => Boolean(task.dueDate))
      .map((task) => {
        const time = task.dueTime ? task.dueTime : "09:00";
        const when = new Date(`${task.dueDate}T${time}`).getTime();
        return { task, when };
      })
      .filter(
        ({ when }) =>
          Number.isFinite(when) && when > now + 60_000 && when <= horizon,
      )
      .slice(0, 50)
      .map(({ task, when }) => ({
        id: taskNotificationId(task.id),
        title: "TaskHub — tarefa chegando",
        body: task.title,
        channelId: NOTIFICATION_CHANNEL_ID,
        smallIcon: "ic_stat_taskhub",
        iconColor: "#235347",
        schedule: { at: new Date(when) },
      }));

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (error) {
    console.warn("[TaskHub] Não foi possível agendar lembretes:", error);
  }
}
