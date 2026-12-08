"use strict";

const { contextBridge, ipcRenderer } = require("electron");

function normalizeAutomationRequest(request) {
  return {
    id: typeof request?.id === "string" ? request.id : "",
    filePath: typeof request?.filePath === "string" ? request.filePath : "",
    permissions: Array.isArray(request?.permissions)
      ? request.permissions.filter((item) => typeof item === "string")
      : [],
  };
}

try {
  contextBridge.exposeInMainWorld(
    "taskhubDesktop",
    Object.freeze({
      isDesktop: true,
      platform: process.platform,
      electronVersion: process.versions.electron,
      showNotification: ({ title, body }) =>
        ipcRenderer.invoke("taskhub:show-notification", { title, body }),
      runAutomation: (request) =>
        ipcRenderer.invoke(
          "taskhub:run-automation",
          normalizeAutomationRequest(request),
        ),
    }),
  );
} catch {
  // Em ambientes sem contexto isolado, a API não é exposta.
}
