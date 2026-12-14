import React from "react";
import { createPortal } from "react-dom";
import { FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaInfoCircle, FaTimes } from "react-icons/fa";

export type ToastVariant = "success" | "danger" | "warning" | "info";

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  title?: string;
  duration?: number;
  onClose?: (id: string) => void;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onClose: (id: string) => void;
}

const ICONS: Record<ToastVariant, React.ReactNode> = {
  success: <FaCheckCircle className="th-toast-icon-success" />,
  danger: <FaTimesCircle className="th-toast-icon-danger" />,
  warning: <FaExclamationTriangle className="th-toast-icon-warning" />,
  info: <FaInfoCircle className="th-toast-icon-info" />,
};

const Toast: React.FC<{ toast: ToastItem; onClose: (id: string) => void }> = ({
  toast,
  onClose,
}) => {
  const variantClasses = {
    success: "th-toast-success",
    danger: "th-toast-danger",
    warning: "th-toast-warning",
    info: "th-toast-info",
  };

  React.useEffect(() => {
    const timer = setTimeout(() => onClose(toast.id), toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onClose]);

  return (
    <div
      className={`th-toast ${variantClasses[toast.variant]}`}
      role="alert"
      aria-live="polite"
    >
      <div className="th-toast-icon" aria-hidden="true">
        {ICONS[toast.variant]}
      </div>
      <div className="th-toast-content">
        {toast.title && <div className="th-toast-title">{toast.title}</div>}
        <div className="th-toast-message">{toast.message}</div>
      </div>
      <button
        type="button"
        className="th-toast-close"
        onClick={() => onClose(toast.id)}
        aria-label="Fechar notificação"
      >
        <FaTimes size={12} />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose }) => {
  if (toasts.length === 0) return null;

  return createPortal(
    <div
      className="th-toast-container"
      role="region"
      aria-label="Notificações"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>,
    document.body,
  );
};

export default ToastContainer;