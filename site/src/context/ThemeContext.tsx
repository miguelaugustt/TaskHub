import React from "react";
import { syncStatusBarTheme } from "../services/nativeMobile";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = React.createContext<ThemeContextValue | undefined>(
  undefined,
);

function readStoredTheme(): string | null {
  try {
    return localStorage.getItem("darkMode");
  } catch {
    return null;
  }
}

function storeTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem("darkMode", mode === "dark" ? "true" : "false");
  } catch {
    // Armazenamento indisponível: o tema continua valendo nesta sessão.
  }
}

function getInitialTheme(): ThemeMode {
  const saved = readStoredTheme();
  if (saved === "true") return "dark";
  if (saved === "false") return "light";
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function applyThemeToDocument(mode: ThemeMode): void {
  document.documentElement.setAttribute("data-theme", mode);
  document.documentElement.setAttribute("data-bs-theme", mode);
  document.documentElement.style.colorScheme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", mode === "dark" ? "#101B1E" : "#F1F4EF");
  }
  // No Android nativo mantém a status bar alinhada ao tema.
  void syncStatusBarTheme(mode === "dark");
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = React.useState<ThemeMode>(() => {
    const initial = getInitialTheme();
    applyThemeToDocument(initial);
    return initial;
  });

  const setTheme = React.useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    storeTheme(mode);
    applyThemeToDocument(mode);
  }, []);

  const toggleTheme = React.useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      storeTheme(next);
      applyThemeToDocument(next);
      return next;
    });
  }, []);

  React.useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider
      value={{ theme, isDark: theme === "dark", setTheme, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme deve ser usado dentro de ThemeProvider");
  }
  return ctx;
}
