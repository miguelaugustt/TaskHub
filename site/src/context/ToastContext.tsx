import React from "react";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimes,
  FaTimesCircle,
} from "react-icons/fa";
import { generateId } from "../utils/security";

export type ToastVariant = "success" | "danger" | "warning" | "info";

interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, title?: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | undefined>(
  undefined,
);

const ICONS: Record<ToastVariant, React.ReactNode> = {
  success: <FaCheckCircle className="text-success" />,
  danger: <FaTimesCircle className="text-danger" />,
  warning: <FaExclamationTriangle className="text-warning" />,
  info: <FaInfoCircle className="text-info" />,
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = React.useCallback(
    (message: string, variant: ToastVariant = "info", title?: string) => {
      const id = generateId("toast");
      setToasts((prev) => [...prev.filter(t => t.variant !== variant || t.message !== message || t.title !== title).slice(-1), { id, message, variant, title }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="th-toast-container"
        role="region"
        aria-live="polite"
        aria-label="Notificações"
      >
        {toasts.map((toast) => (
          <div key={toast.id} className={`th-toast th-toast-${toast.variant}`}>
            <div className="th-toast-icon">{ICONS[toast.variant]}</div>
            <div className="th-toast-content">
              {toast.title && (
                <div className="th-toast-title">{toast.title}</div>
              )}
              <div className="th-toast-message">{toast.message}</div>
            </div>
            <button
              type="button"
              className="th-toast-close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fechar notificação"
            >
              <FaTimes size={12} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast deve ser usado dentro de ToastProvider");
  }
  return ctx;
}
