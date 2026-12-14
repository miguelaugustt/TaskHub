export interface DesktopAutomationRequest {
  id: string;
  filePath: string;
  permissions: string[];
}

export interface DesktopAutomationResult {
  ok: boolean;
  exitCode: number | null;
  output: string;
  executedAt: string;
  durationMs: number;
  timedOut?: boolean;
  error?: string;
}

interface TaskHubDesktopBridge {
  isDesktop: true;
  platform: string;
  electronVersion: string;
  showNotification: ({ title, body }: { title?: string; body?: string }) => Promise<{ success: boolean }>;
  runAutomation?: (
    request: DesktopAutomationRequest,
  ) => Promise<DesktopAutomationResult>;
}

declare global {
  interface Window {
    taskhubDesktop?: TaskHubDesktopBridge;
  }
}

export function getDesktopBridge(): TaskHubDesktopBridge | null {
  if (typeof window === "undefined") return null;
  return window.taskhubDesktop ?? null;
}

export function isRealAutomationAvailable(): boolean {
  return typeof getDesktopBridge()?.runAutomation === "function";
}

export async function showDesktopNotification(
  title: string,
  body: string,
): Promise<{ success: boolean } | null> {
  const bridge = getDesktopBridge();
  if (bridge?.showNotification) return bridge.showNotification({ title, body });

  // Android/APK: cai para notificação nativa do sistema.
  const { notifyNative } = await import("./nativeMobile");
  const delivered = await notifyNative(title, body);
  return delivered ? { success: true } : null;
}

export async function runAutomationOnDesktop(
  request: DesktopAutomationRequest,
): Promise<DesktopAutomationResult | null> {
  const bridge = getDesktopBridge();
  if (!bridge?.runAutomation) return null;
  return bridge.runAutomation(request);
}
