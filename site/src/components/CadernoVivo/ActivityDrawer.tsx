import React from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { isToday } from "date-fns";
import { useData } from "../../context/DataContext";
import { formatRelativeTime, parseLocalDate } from "../../utils/date";

interface ActivityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "notifications" | "history";
}

export const ActivityDrawer: React.FC<ActivityDrawerProps> = ({
  isOpen,
  onClose,
  initialTab = "notifications",
}) => {
  const navigate = useNavigate();
  const { tasks, automations, devices, syncHistory, triggerSync } = useData();
  const [tab, setTab] = React.useState<"notifications" | "history">(initialTab);
  const [dismissedIds, setDismissedIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const overdue = tasks.filter((t) => t.status === "atrasada");
  const todayPending = tasks.filter((t) => {
    const d = parseLocalDate(t.dueDate);
    return d && isToday(d) && t.status !== "concluida";
  });
  const errorAutomations = automations.filter((a) => a.status === "error");
  const offlineMaster = devices.find((d) => d.type === "master" && !d.connected);

  const notifications = [
    ...overdue.slice(0, 4).map((t) => ({
      id: `overdue-${t.id}`,
      title: `Prazo vencido: ${t.title}`,
      detail: "Quer concluir ou reagendar?",
      tone: "danger" as const,
      route: "/tasks?status=atrasada",
    })),
    ...todayPending.slice(0, 4).map((t) => ({
      id: `today-${t.id}`,
      title: `Para hoje: ${t.title}`,
      detail: t.dueTime ? `Prevista para ${t.dueTime}` : "Sem horário fixo",
      tone: "info" as const,
      route: "/calendar",
    })),
    ...errorAutomations.map((a) => ({
      id: `auto-${a.id}`,
      title: `Automação com erro: ${a.name}`,
      detail: "Confira o caminho do script e permissões.",
      tone: "warning" as const,
      route: "/automations",
    })),
    ...(offlineMaster
      ? [
          {
            id: `dev-${offlineMaster.id}`,
            title: `${offlineMaster.name} está offline`,
            detail: "Rotinas locais aguardam conexão.",
            tone: "warning" as const,
            route: "/devices",
          },
        ]
      : []),
  ].filter((n) => !dismissedIds.includes(n.id));

  const todayLogs = syncHistory.filter((entry) => {
    const d = parseLocalDate(entry.timestamp);
    return d ? isToday(d) : false;
  });
  const olderLogs = syncHistory.filter((entry) => {
    const d = parseLocalDate(entry.timestamp);
    return d ? !isToday(d) : true;
  });

  const goTo = (route: string) => {
    onClose();
    navigate(route);
  };

  return createPortal(
    <div
      className="cv-drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Notificações e histórico"
    >
      <aside className="cv-drawer" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <h2 className="cv-display" style={{ margin: 0, fontSize: "1.35rem" }}>
            {tab === "notifications" ? "Notificações" : "Histórico"}
          </h2>
          <button
            type="button"
            className="th-btn th-btn-ghost"
            style={{ minHeight: "38px", padding: "0 12px" }}
            onClick={onClose}
            aria-label="Fechar painel"
          >
            Fechar
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Alternar entre notificações e histórico"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "6px",
            padding: "4px",
            background: "var(--cv-surface-soft)",
            borderRadius: "var(--r-sm)",
            border: "1px solid var(--cv-border)",
            marginBottom: "18px",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "notifications"}
            onClick={() => setTab("notifications")}
            className="th-btn"
            style={{
              minHeight: "36px",
              border: "none",
              background: tab === "notifications" ? "var(--cv-surface)" : "transparent",
              color: tab === "notifications" ? "var(--cv-ink)" : "var(--cv-ink-muted)",
              boxShadow: tab === "notifications" ? "var(--sh-sm)" : "none",
            }}
          >
            Avisos ({notifications.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            onClick={() => setTab("history")}
            className="th-btn"
            style={{
              minHeight: "36px",
              border: "none",
              background: tab === "history" ? "var(--cv-surface)" : "transparent",
              color: tab === "history" ? "var(--cv-ink)" : "var(--cv-ink-muted)",
              boxShadow: tab === "history" ? "var(--sh-sm)" : "none",
            }}
          >
            Histórico ({syncHistory.length})
          </button>
        </div>

        {tab === "notifications" ? (
          notifications.length === 0 ? (
            <div className="th-card p-4 text-center">
              <p className="cv-display mb-1" style={{ fontSize: "1.1rem" }}>
                Silêncio bom por aqui
              </p>
              <p className="text-muted small mb-0">
                Nenhum aviso pendente no momento.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="th-btn th-btn-ghost"
                  style={{ minHeight: "34px", fontSize: "0.8rem", padding: "0 10px" }}
                  onClick={() => setDismissedIds(notifications.map((n) => n.id))}
                >
                  Marcar todas como lidas
                </button>
              </div>
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.route)}
                  className="cv-task-row"
                  style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--cv-ink)" }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--cv-ink-muted)" }}>
                      {item.detail}
                    </div>
                  </div>
                  <span
                    className={`cv-chip ${
                      item.tone === "danger"
                        ? "cv-chip-urgente"
                        : item.tone === "warning"
                          ? "cv-chip-alta"
                          : "cv-chip-media"
                    }`}
                  >
                    Abrir
                  </span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="small text-muted">Registros de sincronização</span>
              <button
                type="button"
                className="th-btn th-btn-secondary"
                style={{ minHeight: "36px", padding: "0 12px", fontSize: "0.82rem" }}
                onClick={() => triggerSync()}
              >
                Sincronizar agora
              </button>
            </div>

            {syncHistory.length === 0 ? (
              <div className="th-card p-4 text-center">
                <p className="cv-display mb-1" style={{ fontSize: "1.05rem" }}>
                  Sem registros ainda
                </p>
                <p className="text-muted small mb-0">
                  Seu histórico aparece aqui conforme você sincroniza ou altera dados.
                </p>
              </div>
            ) : (
              <>
                {todayLogs.length > 0 && (
                  <div>
                    <div className="cv-nav-group-label" style={{ paddingLeft: 0 }}>
                      Hoje
                    </div>
                    {todayLogs.map((entry) => (
                      <div key={entry.id} className="cv-timeline-item">
                        <span className="cv-timeline-dot" aria-hidden="true" />
                        <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{entry.summary}</div>
                        <div className="cv-tabular" style={{ fontSize: "0.75rem", color: "var(--cv-ink-muted)" }}>
                          {formatRelativeTime(entry.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {olderLogs.length > 0 && (
                  <div>
                    <div className="cv-nav-group-label" style={{ paddingLeft: 0 }}>
                      Anteriores
                    </div>
                    {olderLogs.map((entry) => (
                      <div key={entry.id} className="cv-timeline-item">
                        <span className="cv-timeline-dot" aria-hidden="true" />
                        <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{entry.summary}</div>
                        <div className="cv-tabular" style={{ fontSize: "0.75rem", color: "var(--cv-ink-muted)" }}>
                          {formatRelativeTime(entry.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
};

export default ActivityDrawer;
