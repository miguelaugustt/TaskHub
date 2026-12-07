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

export async function runAutomationOnDesktop(
  request: DesktopAutomationRequest,
): Promise<DesktopAutomationResult | null> {
  const bridge = getDesktopBridge();
  if (!bridge?.runAutomation) return null;
  return bridge.runAutomation(request);
}
