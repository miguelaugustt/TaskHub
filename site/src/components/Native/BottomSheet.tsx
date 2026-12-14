import React from "react";
import { createPortal } from "react-dom";

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxHeight?: string;
  showHandle?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxHeight = "80vh",
  showHandle = true,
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

  return createPortal(
    <div
      className="th-bottom-sheet-overlay"
      onClick={closeOnOverlayClick ? onClose : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "bottom-sheet-title" : undefined}
    >
      <div
        className="th-bottom-sheet"
        style={{ maxHeight }}
        onClick={(e) => e.stopPropagation()}
      >
        {(showHandle || title) && (
          <div className="th-bottom-sheet-header">
            {showHandle && <div className="th-bottom-sheet-handle" aria-hidden="true" />}
            {title && <h2 id="bottom-sheet-title" className="th-bottom-sheet-title">{title}</h2>}
          </div>
        )}
        <div className="th-bottom-sheet-content">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export default BottomSheet;