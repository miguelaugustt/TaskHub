import React from "react";
import { NavLink } from "react-router-dom";

interface ListRowProps {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  active?: boolean;
  disabled?: boolean;
  showChevron?: boolean;
}

export const ListRow: React.FC<ListRowProps> = ({
  leading,
  title,
  subtitle,
  trailing,
  href,
  onClick,
  className = "",
  active = false,
  disabled = false,
  showChevron = false,
}) => {
  const content = (
    <>
      {leading && <span className="th-list-leading-icon" aria-hidden="true">{leading}</span>}
      <div className="th-list-content">
        <span className="th-list-title">{title}</span>
        {subtitle && <span className="th-list-subtitle">{subtitle}</span>}
      </div>
      {trailing && <span className="th-list-trailing">{trailing}</span>}
      {showChevron && !trailing && (
        <svg className="th-list-chev" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18l6-6-6-6" />
        </svg>
      )}
    </>
  );

  if (href) {
    return (
      <NavLink
        to={href}
        className={`th-list-row ${active ? "active" : ""} ${disabled ? "disabled" : ""} ${className}`}
        aria-current={active ? "page" : undefined}
        onClick={(e) => {
          if (disabled) e.preventDefault();
        }}
      >
        {content}
      </NavLink>
    );
  }

  return (
    <button
      type="button"
      className={`th-list-row ${active ? "active" : ""} ${disabled ? "disabled" : ""} ${className}`}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-pressed={active}
    >
      {content}
    </button>
  );
};

export default ListRow;