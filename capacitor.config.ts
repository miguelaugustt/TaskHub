import type { CapacitorConfig } from "@capacitor/cli";

/**
 * TaskHub — Configuração Capacitor (Android)
 *
 * Reutiliza o build do site (site/dist) empacotado em WebView nativo.
 * Visual alinhado ao tema "Caderno Vivo" (Papel & Linho).
 */
const config: CapacitorConfig = {
  appId: "com.miguelaugustt.taskhub",
  appName: "TaskHub",
  webDir: "site/dist",
  backgroundColor: "#faf7f2",
  android: {
    backgroundColor: "#faf7f2",
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1100,
      launchAutoHide: true,
      backgroundColor: "#faf7f2",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#faf7f2",
      overlaysWebView: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_taskhub",
      iconColor: "#235347",
    },
  },
};

export default config;
