import type { CapacitorConfig } from "@capacitor/cli";

/**
 * TaskHub — Configuração Capacitor (Android)
 *
 * Reutiliza o build do site (site/dist) empacotado em WebView nativo.
 * Visual alinhado ao tema "TaskHub".
 */
const config: CapacitorConfig = {
  appId: "com.miguelaugustt.taskhub",
  appName: "TaskHub",
  webDir: "site/dist",
  backgroundColor: "#F7F8FC",
  android: {
    backgroundColor: "#F7F8FC",
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1100,
      launchAutoHide: true,
      backgroundColor: "#F7F8FC",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#F7F8FC",
      overlaysWebView: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_taskhub",
      iconColor: "#4355ED",
    },
  },
};

export default config;
