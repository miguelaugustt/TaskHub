"use strict";

const { spawn } = require("node:child_process");
const path = require("node:path");

const windowsDir = path.resolve(__dirname, "..");

let electronPath;
try {
  electronPath = require("electron");
} catch {
  console.error(
    "Electron não encontrado. Execute 'npm install' dentro da pasta windows.",
  );
  process.exit(1);
}

const child = spawn(electronPath, [windowsDir], {
  cwd: windowsDir,
  stdio: "inherit",
  env: { ...process.env, TASKHUB_SMOKE: "1" },
});

child.on("exit", (code) => {
  process.exit(code ?? 1);
});

child.on("error", (error) => {
  console.error("Falha ao executar o Electron:", error);
  process.exit(1);
});
