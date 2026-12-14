import React from "react";
import { NavLink, useLocation } from "react-router-dom";

interface TabItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

interface TabBarProps {
  items: TabItem[];
  hiddenPaths?: string[];
}

export const TabBar: React.FC<TabBarProps> = ({
  items,
  hiddenPaths = ["/login", "/register"],
}) => {
  const location = useLocation();

  if (hiddenPaths.includes(location.pathname)) {
    return null;
  }

  return (
    <nav className="th-tab-bar" role="navigation" aria-label="Navegação principal">
      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `th-tab-item ${isActive ? "active" : ""}`
          }
          aria-current={location.pathname === item.path ? "page" : undefined}
          end={item.path === "/dashboard"}
        >
          <span className="th-tab-icon" aria-hidden="true">{item.icon}</span>
          <span className="th-tab-label">{item.label}</span>
          {item.badge !== undefined && Number(item.badge) > 0 && (
            <span className="th-tab-badge" aria-label={`${item.badge} itens`}>
              {typeof item.badge === "number" && item.badge > 99 ? "99+" : item.badge}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default TabBar;