"use strict";

const {
  app,
  BrowserWindow,
  Menu,
  protocol,
  screen,
  session,
  shell,
} = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const APP_SCHEME = "taskhub";
const APP_HOST = "app";
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const DEV_URL = process.env.TASKHUB_DEV_URL || "http://127.0.0.1:3000";
const useDevServer = !app.isPackaged && process.env.TASKHUB_DEV === "1";
const isSmokeTest = process.env.TASKHUB_SMOKE === "1";
const isHiddenTest = process.env.TASKHUB_HIDDEN === "1";

if (isSmokeTest) {
  const smokeProfile = path.join(app.getPath("temp"), "taskhub-smoke-profile");
  try {
    fs.rmSync(smokeProfile, { recursive: true, force: true });
  } catch {
    // Perfil antigo em uso: o Electron recria os arquivos necessários.
  }
  app.setPath("userData", smokeProfile);
}

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".map": "application/json; charset=utf-8",
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

let mainWindow = null;

function siteRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "site")
    : path.join(__dirname, "..", "site", "dist");
}

function mimeTypeFor(filePath) {
  return (
    MIME_TYPES[path.extname(filePath).toLowerCase()] ||
    "application/octet-stream"
  );
}

function safeSiteFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return { forbidden: true };
  }

  if (decoded.includes("\0")) return { forbidden: true };

  const root = path.resolve(siteRoot());
  const relative = decoded.replace(/^[/\\]+/, "");
  const candidate = path.resolve(root, relative);

  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    return { forbidden: true };
  }

  if (path.extname(candidate)) {
    return { filePath: candidate };
  }

  return { filePath: path.join(root, "index.html") };
}

async function readSiteFile(filePath) {
  try {
    const data = await fs.promises.readFile(filePath);
    const headers = {
      "Content-Type": mimeTypeFor(filePath),
      "Content-Security-Policy": CSP,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": filePath.includes(`${path.sep}assets${path.sep}`)
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    };
    return new Response(data, { status: 200, headers });
  } catch {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    let url;
    try {
      url = new URL(request.url);
    } catch {
      return new Response("Bad request", { status: 400 });
    }

    if (url.host !== APP_HOST) {
      return new Response("Not found", { status: 404 });
    }

    const target = safeSiteFile(url.pathname);
    if (target.forbidden) {
      return new Response("Forbidden", { status: 403 });
    }

    return readSiteFile(target.filePath);
  });
}

function stateFilePath() {
  return path.join(app.getPath("userData"), "window-state.json");
}

function readWindowState() {
  try {
    const raw = fs.readFileSync(stateFilePath(), "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function isVisibleOnSomeDisplay(bounds) {
  return screen.getAllDisplays().some(({ workArea }) => {
    return (
      bounds.x < workArea.x + workArea.width &&
      bounds.x + bounds.width > workArea.x &&
      bounds.y < workArea.y + workArea.height &&
      bounds.y + bounds.height > workArea.y
    );
  });
}

function initialWindowOptions() {
  const state = readWindowState();
  const width = Number.isFinite(state.width)
    ? Math.min(3840, Math.max(960, state.width))
    : 1280;
  const height = Number.isFinite(state.height)
    ? Math.min(2160, Math.max(640, state.height))
    : 800;

  const options = {
    width,
    height,
    minWidth: 900,
    minHeight: 620,
    show: false,
    backgroundColor: "#0b1736",
    title: "TaskHub",
    autoHideMenuBar: true,
    paintWhenInitiallyHidden: true,
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webviewTag: false,
      allowRunningInsecureContent: false,
    },
  };

  if (
    Number.isFinite(state.x) &&
    Number.isFinite(state.y) &&
    isVisibleOnSomeDisplay({ x: state.x, y: state.y, width, height })
  ) {
    options.x = Math.round(state.x);
    options.y = Math.round(state.y);
  }

  return { options, maximized: state.maximized === true };
}

function persistWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  try {
    const bounds = mainWindow.getNormalBounds();
    fs.writeFileSync(
      stateFilePath(),
      JSON.stringify(
        {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
          maximized: mainWindow.isMaximized(),
        },
        null,
        2,
      ),
    );
  } catch (error) {
    console.error("Não foi possível salvar o estado da janela:", error);
  }
}

function isInternalNavigation(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === `${APP_SCHEME}:` && url.host === APP_HOST) return true;
    if (useDevServer) {
      return url.origin === new URL(DEV_URL).origin;
    }
    return false;
  } catch {
    return false;
  }
}

function openExternalIfWeb(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === "https:" || url.protocol === "http:") {
      void shell.openExternal(url.toString());
    }
  } catch {
    // URL inválida: ignora.
  }
}

function createWindow() {
  const { options, maximized } = initialWindowOptions();
  mainWindow = new BrowserWindow(options);

  if (maximized) mainWindow.maximize();

  Menu.setApplicationMenu(null);

  mainWindow.once("ready-to-show", () => {
    if (!isSmokeTest && !isHiddenTest) mainWindow.show();
  });

  mainWindow.on("close", persistWindowState);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalIfWeb(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (isInternalNavigation(url)) return;
    event.preventDefault();
    openExternalIfWeb(url);
  });

  mainWindow.webContents.on(
    "will-attach-webview",
    (event) => {
      event.preventDefault();
    },
  );

  if (isSmokeTest) {
    runSmokeTest(mainWindow);
  }

  const targetUrl = useDevServer ? DEV_URL : `${APP_ORIGIN}/`;

  mainWindow.loadURL(targetUrl).catch((error) => {
    console.error("Falha ao carregar a interface:", error);
  });
}

async function waitForText(window, needle, timeoutMs = 15000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const text = await window.webContents.executeJavaScript(
      "document.body ? document.body.innerText : ''",
      true,
    );
    if (String(text).includes(needle)) return String(text);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return null;
}

function runSmokeTest(window) {
  const errors = [];

  window.webContents.on("console-message", (...args) => {
    const details =
      args[1] && typeof args[1] === "object"
        ? args[1]
        : { level: args[1], message: args[2] };
    const level = details.level;
    if (level === "error" || level === 3) {
      errors.push(String(details.message || ""));
    }
  });

  window.webContents.on("render-process-gone", (_event, details) => {
    errors.push(`render-process-gone: ${details.reason}`);
  });

  window.webContents.once("did-finish-load", () => {
    setTimeout(async () => {
      try {
        const text = await window.webContents.executeJavaScript(
          "document.body ? document.body.innerText : ''",
          true,
        );
        console.log(
          "SMOKE_TEXT:",
          String(text).replace(/\s+/g, " ").slice(0, 600),
        );

        const diagnostics = await window.webContents.executeJavaScript(
          `(() => {
            let storage = false;
            try {
              localStorage.setItem("__smoke", "1");
              storage = localStorage.getItem("__smoke") === "1";
              localStorage.removeItem("__smoke");
            } catch {
              storage = false;
            }
            return {
              secure: window.isSecureContext === true,
              subtle: Boolean(window.crypto && window.crypto.subtle),
              storage,
              route: window.location.href,
            };
          })()`,
          true,
        );
        console.log("SMOKE_DIAGNOSTICS:", JSON.stringify(diagnostics));

        const image = await window.webContents.capturePage();
        const screenshotPath = path.join(
          app.getPath("temp"),
          "taskhub-smoke.png",
        );
        fs.writeFileSync(screenshotPath, image.toPNG());
        console.log("SMOKE_SCREENSHOT:", screenshotPath);

        if (!String(text).includes("TaskHub")) {
          errors.push("A interface não renderizou o título TaskHub.");
        }
        if (String(text).includes("Página não encontrada")) {
          errors.push("O roteador iniciou em uma rota inexistente.");
        }
        if (!diagnostics.secure) {
          errors.push("A janela não está em contexto seguro.");
        }
        if (!diagnostics.subtle) {
          errors.push("Web Crypto (crypto.subtle) não está disponível.");
        }
        if (!diagnostics.storage) {
          errors.push("localStorage não está disponível.");
        }

        if (errors.length === 0) {
          const registration = await window.webContents.executeJavaScript(
            `(async () => {
              const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
              const clickText = (text) => {
                const element = [...document.querySelectorAll("a, button")].find(
                  (node) => (node.textContent || "").trim() === text,
                );
                if (!element) return false;
                element.click();
                return true;
              };
              if (!clickText("Criar conta")) return { ok: false, reason: "link" };
              await wait(500);
              const inputs = [...document.querySelectorAll("input")];
              const name = inputs.find((input) => input.type === "text");
              const email = inputs.find((input) => input.type === "email");
              const passwords = inputs.filter(
                (input) => input.type === "password",
              );
              if (!name || !email || passwords.length < 2) {
                return { ok: false, reason: "fields" };
              }
              const setter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                "value",
              ).set;
              const fill = (input, value) => {
                setter.call(input, value);
                input.dispatchEvent(new Event("input", { bubbles: true }));
                input.dispatchEvent(new Event("change", { bubbles: true }));
              };
              fill(name, "Teste Windows");
              fill(email, "smoke@example.com");
              fill(passwords[0], "Teste@Hub2026!");
              fill(passwords[1], "Teste@Hub2026!");
              await wait(150);
              const submit = document.querySelector('button[type="submit"]');
              if (!submit) return { ok: false, reason: "submit" };
              submit.click();
              return { ok: true };
            })()`,
            true,
          );
          console.log("SMOKE_REGISTER:", JSON.stringify(registration));

          if (!registration.ok) {
            errors.push(`Falha ao preencher o cadastro: ${registration.reason}`);
          } else {
            const dashboardText = await waitForText(
              window,
              "TOTAL DE TAREFAS",
              20000,
            );

            if (!dashboardText) {
              errors.push("O cadastro local não abriu o dashboard.");
            } else {
              console.log("SMOKE_DASHBOARD_OK");

              const authState = await window.webContents.executeJavaScript(
                `(() => {
                  try {
                    const accounts = JSON.parse(
                      localStorage.getItem("taskhub_accounts_v2") || "[]",
                    );
                    const current =
                      localStorage.getItem("taskhub_user") ||
                      sessionStorage.getItem("taskhub_user");
                    return {
                      accounts: accounts.length,
                      pbkdf2: String(
                        (accounts[0] && accounts[0].passwordHash) || "",
                      ).startsWith("pbkdf2-sha256$"),
                      loggedIn: Boolean(current),
                    };
                  } catch (error) {
                    return { error: String(error) };
                  }
                })()`,
                true,
              );
              console.log("SMOKE_AUTH:", JSON.stringify(authState));

              if (authState.accounts !== 1) {
                errors.push("A conta local não foi criada.");
              }
              if (!authState.pbkdf2) {
                errors.push("O hash PBKDF2 não foi usado.");
              }
              if (!authState.loggedIn) {
                errors.push("A sessão local não foi persistida.");
              }

              if (!window.isVisible()) {
                window.showInactive();
              }
              await new Promise((resolve) => setTimeout(resolve, 600));

              const dashboardImage = await window.webContents.capturePage();
              const dashboardScreenshotPath = path.join(
                app.getPath("temp"),
                "taskhub-smoke-dashboard.png",
              );
              fs.writeFileSync(
                dashboardScreenshotPath,
                dashboardImage.toPNG(),
              );
              console.log(
                "SMOKE_DASHBOARD_SCREENSHOT:",
                dashboardScreenshotPath,
              );
            }
          }
        }

        if (errors.length > 0) {
          console.error("SMOKE_ERRORS:", JSON.stringify(errors));
        } else {
          console.log("SMOKE_OK");
        }
        app.exit(errors.length > 0 ? 1 : 0);
      } catch (error) {
        console.error("SMOKE_FAILED:", error);
        app.exit(1);
      }
    }, 1500);
  });

  window.webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedUrl) => {
      console.error(
        `Falha ao carregar ${validatedUrl}: ${errorCode} ${errorDescription}`,
      );
      errors.push(`did-fail-load: ${errorDescription}`);
    },
  );
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.on("web-contents-created", (_event, contents) => {
    contents.on("will-attach-webview", (event) => {
      event.preventDefault();
    });
  });

  app.whenReady().then(() => {
    app.setAppUserModelId("com.miguelaugustt.taskhub");

    session.defaultSession.setPermissionRequestHandler(
      (_webContents, _permission, callback) => callback(false),
    );
    session.defaultSession.setPermissionCheckHandler(() => false);

    registerAppProtocol();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
