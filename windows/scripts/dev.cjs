"use strict";

const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");

const windowsDir = path.resolve(__dirname, "..");
const siteDir = path.resolve(windowsDir, "..", "site");
const port = 3000;

let viteProcess = null;
let electronProcess = null;
let shuttingDown = false;

function killTree(child) {
  if (!child || child.killed) return;

  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }

  child.kill("SIGTERM");
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  killTree(electronProcess);
  killTree(viteProcess);
  setTimeout(() => process.exit(code), 400);
}

function waitForPort(targetPort, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();

    const attempt = () => {
      if (shuttingDown) return;

      const socket = net.connect({ port: targetPort, host: "127.0.0.1" });
      socket.once("connect", () => {
        socket.destroy();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error(`Timeout aguardando a porta ${targetPort}.`));
          return;
        }
        setTimeout(attempt, 300);
      });
    };

    attempt();
  });
}

async function main() {
  console.log("[TaskHub] Iniciando o site em modo desenvolvimento...");

  const isWindows = process.platform === "win32";
  viteProcess = spawn(
    isWindows ? process.env.ComSpec || "cmd.exe" : "npm",
    isWindows ? ["/d", "/s", "/c", "npm run dev"] : ["run", "dev"],
    {
      cwd: siteDir,
      stdio: "inherit",
      env: { ...process.env, TASKHUB_NO_OPEN: "1" },
    },
  );

  viteProcess.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[TaskHub] O servidor do site encerrou (código ${code}).`);
      shutdown(code ?? 1);
    }
  });

  await waitForPort(port);
  console.log("[TaskHub] Site pronto. Abrindo o aplicativo Windows...");

  let electronPath;
  try {
    electronPath = require("electron");
  } catch {
    throw new Error(
      "Electron não encontrado. Execute 'npm install' dentro da pasta windows.",
    );
  }

  electronProcess = spawn(electronPath, [windowsDir], {
    cwd: windowsDir,
    stdio: "inherit",
    env: { ...process.env, TASKHUB_DEV: "1" },
  });

  electronProcess.on("exit", (code) => {
    shutdown(code ?? 0);
  });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

main().catch((error) => {
  console.error("[TaskHub] Falha ao iniciar:", error.message);
  shutdown(1);
});
