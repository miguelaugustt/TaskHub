import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/tokens.css";
import "./styles/main.css";
import "./styles/components.css";
import "./styles/caderno-vivo.css";
import "./styles/redesign.css";
import App from "./App";
import { isNativeMobile } from "./services/nativeMobile";

if (import.meta.env.PROD && "serviceWorker" in navigator &&
    !window.taskhubDesktop && !isNativeMobile()) {
  void navigator.serviceWorker.register("/sw.js").catch((error) => {
    console.warn("Não foi possível preparar o acesso offline.", error);
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
