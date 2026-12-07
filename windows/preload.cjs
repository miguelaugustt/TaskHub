"use strict";

const { contextBridge } = require("electron");

try {
  contextBridge.exposeInMainWorld(
    "taskhubDesktop",
    Object.freeze({
      isDesktop: true,
      platform: process.platform,
      electronVersion: process.versions.electron,
    }),
  );
} catch {
  // Em ambientes sem contexto isolado, a API não é exposta.
}
