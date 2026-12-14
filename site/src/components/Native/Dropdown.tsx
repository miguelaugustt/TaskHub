import React from "react";
import { createPortal } from "react-dom";
import { FaTimes } from "react-icons/fa";

export interface DropdownItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  divider?: boolean;
  disabled?: boolean;
}

export interface DropdownProps {
  trigger: React.ReactElement;
  items: DropdownItem[];
  align?: "start" | "end";
}

export const Dropdown: React.FC<DropdownProps> = ({
  trigger,
  items,
  align = "end",
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  const openDropdown = () => setIsOpen(true);
  const closeDropdown = () => setIsOpen(false);

  const handleItemClick = (item: DropdownItem) => {
    if (!item.disabled && !item.divider) {
      item.onClick();
      closeDropdown();
    }
  };

  const clonedTrigger = React.cloneElement(trigger, {
    ref: triggerRef,
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      if (trigger.props.onClick) trigger.props.onClick(e);
      setIsOpen((prev) => !prev);
    },
    "aria-haspopup": "true",
    "aria-expanded": isOpen,
  });

  if (!isOpen) {
    return <>{clonedTrigger}</>;
  }

  return (
    <>
      {clonedTrigger}
      {createPortal(
        <div
          ref={dropdownRef}
          className={`th-dropdown ${align === "end" ? "th-dropdown-end" : ""}`}
          role="menu"
          onKeyDown={handleKeyDown}
        >
          <div className="th-dropdown-backdrop" onClick={closeDropdown} />
          <div className="th-dropdown-menu">
            {items.map((item, index) =>
              item.divider ? (
                <div key={`divider-${index}`} className="th-dropdown-divider" role="separator" />
              ) : (
                <button
                  key={index}
                  type="button"
                  className={`th-dropdown-item ${item.danger ? "th-dropdown-item-danger" : ""} ${item.disabled ? "th-dropdown-item-disabled" : ""}`}
                  onClick={() => handleItemClick(item)}
                  disabled={item.disabled}
                  role="menuitem"
                  tabIndex={-1}
                >
                  {item.icon && <span className="th-dropdown-item-icon" aria-hidden="true">{item.icon}</span>}
                  <span className="th-dropdown-item-label">{item.label}</span>
                </button>
              )
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};

export default Dropdown;