import React from "react";
import { useNavigate } from "react-router-dom";
import { initNativeShell, isNativeMobile } from "../../services/nativeMobile";

const ROOT_PATHS = ["/dashboard", "/login", "/register", "/"];

/**
 * Ponte nativa do app Android (Capacitor).
 * - Esconde o splash ao iniciar
 * - Botão voltar do Android navega no histórico ou sai do app
 * - Deep links `taskhub://app/...` abrem a rota correspondente
 *
 * Inerte no navegador e no Electron.
 */
const NativeBridge: React.FC = () => {
  const navigate = useNavigate();
  const pathRef = React.useRef(window.location.pathname);
  pathRef.current = window.location.pathname;

  React.useEffect(() => {
    if (!isNativeMobile()) return;

    void initNativeShell();

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    void import("@capacitor/app").then(({ App }) => {
      if (cancelled) return;

      void App.addListener("backButton", ({ canGoBack }) => {
        if (!ROOT_PATHS.includes(pathRef.current) && canGoBack) {
          window.history.back();
        } else {
          void App.exitApp();
        }
      }).then((handle) => {
        cleanups.push(() => void handle.remove());
      });

      void App.addListener("appUrlOpen", (event) => {
        try {
          const url = new URL(event.url);
          const path = url.pathname || "/dashboard";
          if (path.startsWith("/")) {
            navigate(`${path}${url.search}${url.hash}`);
          }
        } catch {
          // URL inválida: ignora.
        }
      }).then((handle) => {
        cleanups.push(() => void handle.remove());
      });
    });

    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
    };
  }, [navigate]);

  return null;
};

export default NativeBridge;
