import React from "react";
import { Link, useLocation } from "react-router-dom";

interface AppBarProps {
  title: string;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  backHref?: string;
}

export const AppBar: React.FC<AppBarProps> = ({
  title,
  leading,
  actions,
  backHref,
}) => {
  const location = useLocation();

  const defaultLeading = backHref ? (
    <Link
      to={backHref}
      className="th-icon-btn"
      aria-label="Voltar"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
    </Link>
  ) : leading;

  return (
    <header className="th-app-bar" role="banner">
      <div className="th-app-bar-leading">
        {defaultLeading}
      </div>
      <h1 className="th-app-title">{title}</h1>
      <div className="th-app-actions">
        {actions}
      </div>
    </header>
  );
};

export default AppBar;