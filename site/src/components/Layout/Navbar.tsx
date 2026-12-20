import React from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useData } from "../../context/DataContext";
import { Avatar } from "../Native/Avatar";
import { BottomSheet } from "../Native/BottomSheet";
import { ActivityDrawer } from "../CadernoVivo/ActivityDrawer";
import BrandMark from "../Brand/BrandMark";
import ThemeIcon from "../Common/ThemeIcon";

interface NavItemDef {
  path: string;
  label: string;
  group: "rotina" | "sistema";
  icon: React.ReactNode;
}

const IconHome = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
  </svg>
);

const IconTasks = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="m8.5 12.2 2.3 2.3 4.7-5" />
  </svg>
);

const IconCalendar = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="3.5" />
    <path d="M8 3v4M16 3v4M3 10h18" />
  </svg>
);

const IconAuto = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </svg>
);

const IconDevices = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="12" rx="2.5" />
    <path d="M8 20h8M12 16v4" />
  </svg>
);

const IconSettings = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .69.4 1.31 1.02 1.58.3.13.62.2.95.2H21a2 2 0 1 1 0 4h-.09c-.69 0-1.31.4-1.51 1.02Z" />
  </svg>
);

const IconBell = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9Z" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

const IconMore = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="5" cy="12" r="1.5" />
    <circle cx="12" cy="12" r="1.5" />
    <circle cx="19" cy="12" r="1.5" />
  </svg>
);

const IconRefresh = ({ spinning = false }: { spinning?: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={spinning ? "cv-sync-icon-spinning" : undefined}
  >
    <path d="M20 11a8.1 8.1 0 0 0-14.7-3L4 10" />
    <path d="M4 4v6h6" />
    <path d="M4 13a8.1 8.1 0 0 0 14.7 3L20 14" />
    <path d="M20 20v-6h-6" />
  </svg>
);

const NAV_ITEMS: NavItemDef[] = [
  { path: "/dashboard", label: "Início", group: "rotina", icon: <IconHome /> },
  { path: "/tasks", label: "Tarefas", group: "rotina", icon: <IconTasks /> },
  { path: "/calendar", label: "Calendário", group: "rotina", icon: <IconCalendar /> },
  { path: "/automations", label: "Automações", group: "sistema", icon: <IconAuto /> },
  { path: "/devices", label: "Dispositivos", group: "sistema", icon: <IconDevices /> },
  { path: "/settings", label: "Configurações", group: "sistema", icon: <IconSettings /> },
];

const MOBILE_PRIMARY_PATHS = ["/dashboard", "/tasks", "/calendar", "/automations"];

const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, isCloudMode } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { tasks, devices, triggerSync, syncStatus } = useData();

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [drawerTab, setDrawerTab] = React.useState<"notifications" | "history">("notifications");
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [isSyncing, setIsSyncing] = React.useState(false);

  if (
    !isAuthenticated ||
    location.pathname === "/login" ||
    location.pathname === "/register"
  ) {
    return null;
  }

  const activeDevices = devices.filter((d) => d.connected).length;
  const openTasksCount = tasks.filter(
    (t) => t.status !== "concluida" && t.status !== "cancelada",
  ).length;
  const overdueCount = tasks.filter((t) => t.status === "atrasada").length;

  const currentTitle =
    NAV_ITEMS.find((i) => i.path === location.pathname)?.label || "TaskHub";

  const handleLogout = () => {
    setMoreOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const syncLabel=syncStatus.state==="storage"?"Falha no armazenamento":syncStatus.state==="offline"?"Sem internet":syncStatus.state==="retry"?"Tentando sincronizar":syncStatus.pending?"Enviando alterações":"";
  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await triggerSync();
    } finally {
      setIsSyncing(false);
    }
  };

  const openActivity = (tab: "notifications" | "history") => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const renderBadge = (path: string) => {
    if (path === "/tasks" && openTasksCount > 0) return openTasksCount;
    if (path === "/devices" && activeDevices > 0) return activeDevices;
    return undefined;
  };

  return (
    <>
      {/* Barra lateral (Desktop >= 992px) */}
      <aside className="cv-sidebar" aria-label="Navegação lateral">
        <NavLink to="/dashboard" className="cv-brand-lockup mb-3">
          <BrandMark />
          <span className="cv-brand-name">TaskHub</span>
        </NavLink>

        <nav style={{ display: "flex", flexDirection: "column", gap: "2px", flex: 1 }}>
          <div className="cv-nav-group-label">Organização</div>
          {NAV_ITEMS.filter((i) => i.group === "rotina").map((item) => {
            const badge = renderBadge(item.path);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `cv-nav-link ${isActive ? "active" : ""}`}
                end={item.path === "/dashboard"}
              >
                {item.icon}
                <span>{item.label}</span>
                {badge !== undefined && <span className="cv-nav-badge">{badge}</span>}
              </NavLink>
            );
          })}

          <div className="cv-nav-group-label mt-2">Ferramentas</div>
          {NAV_ITEMS.filter((i) => i.group === "sistema").map((item) => {
            const badge = renderBadge(item.path);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `cv-nav-link ${isActive ? "active" : ""}`}
              >
                {item.icon}
                <span>{item.label}</span>
                {badge !== undefined && <span className="cv-nav-badge">{badge}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Ações rápidas e perfil no rodapé da sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingTop: "12px", borderTop: "1px solid var(--cv-border)" }}>
          {!isCloudMode && <NavLink className="small text-center" to="/settings?section=sync">Conta local offline</NavLink>}
          {syncLabel && <NavLink className="sync-warning" to="/settings?section=sync">{syncLabel} · {syncStatus.pending}</NavLink>}
          <div className="side-tools">
            <button
              type="button"
              className="th-btn th-btn-ghost"
              style={{ minHeight: "40px", padding: "0 10px" }}
              onClick={() => void handleSync()}
              hidden={!isCloudMode} disabled={isSyncing}
              aria-label={syncLabel ? syncLabel + ". Atualizar dados" : "Atualizar dados"} data-pending={!!syncLabel}
              title="Enviar e receber alterações"
            >
              <IconRefresh spinning={isSyncing || syncStatus.state==="syncing"} />
              <span className="visually-hidden">Atualizar</span>
            </button>
            <button
              type="button"
              className="th-btn th-btn-ghost flex-grow-1"
              style={{ minHeight: "40px", fontSize: "0.85rem", justifyContent: "center", padding: "0 8px" }}
              onClick={() => openActivity("notifications")}
            >
              <IconBell />
              <span>Avisos</span>
              {overdueCount > 0 && (
                <span className="cv-chip cv-chip-urgente cv-tabular" style={{ marginLeft: "auto", padding: "2px 7px" }}>
                  {overdueCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="th-btn th-btn-ghost"
              style={{ minHeight: "40px", padding: "0 10px" }}
              onClick={toggleTheme}
              aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
              title={isDark ? "Modo claro" : "Modo escuro"}
            >
              <ThemeIcon isDark={isDark} />
            </button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 10px",
              borderRadius: "var(--r-md)",
              background: "var(--cv-surface-soft)",
            }}
          >
            <Avatar
              name={user?.name || user?.email}
              size="sm"
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: "0.85rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.name || "Você"}
              </div>
              <div style={{ fontSize: "0.72rem", color: "var(--cv-ink-muted)" }}>
                {activeDevices > 0 ? `${activeDevices} ${activeDevices===1?'aparelho ativo':'aparelhos ativos'}` : "Minha conta"}
              </div>
            </div>
            <button
              type="button"
              className="th-btn th-btn-ghost"
              style={{ minHeight: "34px", padding: "0 8px", fontSize: "0.78rem", color: "var(--cv-danger-ink)" }}
              onClick={handleLogout}
              aria-label="Sair da conta"
            >
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Topbar Mobile (< 992px) */}
      <header className="cv-mobile-topbar" role="banner">
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <BrandMark style={{ width: "32px", height: "32px" }} />
          <span className="cv-display" style={{ fontSize: "1.15rem", fontWeight: 600 }}>
            {currentTitle}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            className="th-icon-btn"
            onClick={() => void handleSync()}
            hidden={!isCloudMode} disabled={isSyncing}
            aria-label={syncLabel ? syncLabel + ". Atualizar dados" : "Atualizar dados"} data-pending={!!syncLabel}
            title="Enviar e receber alterações"
          >
            <IconRefresh spinning={isSyncing || syncStatus.state==="syncing"} />
          </button>
          <button
            type="button"
            className="th-icon-btn"
            onClick={() => openActivity("notifications")}
            aria-label="Notificações e histórico"
          >
            <IconBell />
          </button>
          <button
            type="button"
            className="th-icon-btn"
            onClick={toggleTheme}
            aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
          >
            <ThemeIcon isDark={isDark} />
          </button>
        </div>
      </header>

      {/* Navegação inferior Mobile: 4 principais + Mais */}
      <nav className="cv-mobile-bottombar" aria-label="Navegação principal">
        {NAV_ITEMS.filter((i) => MOBILE_PRIMARY_PATHS.includes(i.path)).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `cv-mobile-tab ${isActive ? "active" : ""}`}
            end={item.path === "/dashboard"}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`cv-mobile-tab ${location.pathname === "/devices" || location.pathname === "/settings" ? "active" : ""}`}
          onClick={() => setMoreOpen(true)}
          aria-label="Mais opções de navegação"
        >
          <IconMore />
          <span>Mais</span>
        </button>
      </nav>

      {/* Menu "Mais" no Mobile */}
      <BottomSheet
        isOpen={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="Mais opções"
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <button
            type="button"
            className="cv-task-row"
            style={{ width: "100%", cursor: "pointer" }}
            onClick={() => {
              setMoreOpen(false);
              navigate("/devices");
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 600 }}>
              <IconDevices /> Dispositivos
            </span>
            <span className="cv-chip cv-chip-primary cv-tabular">{activeDevices} {activeDevices===1?"ativo":"ativos"}</span>
          </button>

          <button
            type="button"
            className="cv-task-row"
            style={{ width: "100%", cursor: "pointer" }}
            onClick={() => {
              setMoreOpen(false);
              openActivity("history");
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 600 }}>
              <IconBell /> Histórico e avisos
            </span>
          </button>

          <button
            type="button"
            className="cv-task-row"
            style={{ width: "100%", cursor: "pointer" }}
            onClick={() => {
              setMoreOpen(false);
              navigate("/settings");
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 600 }}>
              <IconSettings /> Configurações
            </span>
          </button>

          <button
            type="button"
            className="th-btn th-btn-danger mt-2"
            onClick={handleLogout}
          >
            Sair da conta
          </button>
        </div>
      </BottomSheet>

      <ActivityDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        initialTab={drawerTab}
      />
    </>
  );
};

export default Navbar;
