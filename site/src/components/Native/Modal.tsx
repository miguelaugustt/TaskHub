import React from "react";
import { createPortal } from "react-dom";
import { FaTimes } from "react-icons/fa";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && closeOnEscape) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "th-modal-sm",
    md: "th-modal-md",
    lg: "th-modal-lg",
    xl: "th-modal-xl",
    full: "th-modal-full",
  };

  return createPortal(
    <div
      className="th-modal-overlay"
      onClick={closeOnOverlayClick ? onClose : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
    >
      <div
        className={`th-modal ${sizeClasses[size]}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || showCloseButton) && (
          <div className="th-modal-header">
            {title && <h2 id="modal-title" className="th-modal-title">{title}</h2>}
            {showCloseButton && (
              <button
                type="button"
                className="th-modal-close"
                onClick={onClose}
                aria-label="Fechar"
              >
                <FaTimes size={18} />
              </button>
            )}
          </div>
        )}
        <div className="th-modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export default Modal;