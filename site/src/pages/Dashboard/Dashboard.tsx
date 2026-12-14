import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Task, TaskPriority } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import {
  formatLocalDate,
  getTimeOfDayGreeting,
  parseLocalDate,
  toInputDateString,
} from "../../utils/date";
import PriorityChip from "../../components/CadernoVivo/PriorityChip";
import TaskModal from "../../components/Tasks/TaskModal";

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgente: 4,
  alta: 3,
  media: 2,
  baixa: 1,
};

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { tasks, automations, devices, preferences, addTask, toggleTaskStatus } =
    useData();
  const { showToast } = useToast();
  const [showNewModal, setShowNewModal] = React.useState(false);

  const today = new Date();
  const pendingTasks = tasks.filter(
    (t) => t.status === "pendente" || t.status === "em_andamento",
  );
  const completedTasks = tasks.filter((t) => t.status === "concluida");
  const overdueTasks = tasks.filter((t) => t.status === "atrasada");
  const todayTasks = tasks.filter((t) => {
    const d = parseLocalDate(t.dueDate);
    return d ? isSameDay(d, today) : false;
  });

  const activeAutomations = automations.filter((a) => a.enabled).length;
  const onlineDevices = devices.filter((d) => d.connected).length;
  const doneToday = todayTasks.filter((t) => t.status === "concluida").length;
  const dayProgress =
    todayTasks.length > 0 ? Math.round((doneToday / todayTasks.length) * 100) : 0;

  const focusTask = React.useMemo(() => {
    const open = [...todayTasks, ...overdueTasks, ...pendingTasks].filter(
      (t) => t.status !== "concluida" && t.status !== "cancelada",
    );
    open.sort(
      (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority],
    );
    return open[0] ?? null;
  }, [todayTasks, overdueTasks, pendingTasks]);

  const handleToggle = (task: Task) => {
    toggleTaskStatus(task.id);
    if (task.status !== "concluida") {
      showToast(`"${task.title}" concluída. Um passo a menos hoje.`, "success");
    }
  };

  const handleQuickCreate = (taskData: Omit<Task, "id" | "createdAt">) => {
    addTask(taskData);
    showToast("Anotado no seu caderno.", "success");
  };

  const statItems = [
    {
      label: "Total de tarefas",
      value: tasks.length,
      hint: `${pendingTasks.length} em aberto`,
      to: "/tasks",
    },
    {
      label: "Concluídas",
      value: completedTasks.length,
      hint:
        tasks.length > 0
          ? `${Math.round((completedTasks.length / tasks.length) * 100)}% do total`
          : "Sem registros",
      to: "/tasks?status=concluida",
    },
    {
      label: "Para hoje",
      value: todayTasks.length,
      hint: `${doneToday} feita(s) hoje`,
      to: "/calendar",
    },
    {
      label: "Atrasadas",
      value: overdueTasks.length,
      hint: overdueTasks.length === 0 ? "Tudo em dia" : "Merece atenção",
      to: "/tasks?status=atrasada",
    },
  ];

  return (
    <section className="animate-fade-in-down" aria-labelledby="dash-greeting">
      {/* Cabeçalho humano */}
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: "16px",
          marginBottom: "26px",
        }}
      >
        <div>
          <p
            style={{
              margin: "0 0 6px",
              fontSize: "0.875rem",
              color: "var(--cv-ink-muted)",
            }}
          >
            {(() => {
              const raw = format(today, "EEEE, dd 'de' MMMM", { locale: ptBR });
              return raw.charAt(0).toUpperCase() + raw.slice(1);
            })()}
          </p>
          <h1 id="dash-greeting" className="page-title">
            {getTimeOfDayGreeting(today)}, {user?.name?.split(" ")[0] || "Usuário"}.
          </h1>
          <p className="page-subtitle mt-1">
            <span className="cv-tabular">{activeAutomations}</span> automação(ões) ativa(s) ·{" "}
            <span className="cv-tabular">{onlineDevices}</span> dispositivo(s) online
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <Link
            to="/tasks"
            className="th-btn th-btn-outline text-decoration-none"
            style={{ padding: "0 16px" }}
          >
            Ver todas tarefas
          </Link>
          <button
            type="button"
            className="th-btn th-btn-accent"
            style={{ padding: "0 18px" }}
            onClick={() => setShowNewModal(true)}
          >
            <span aria-hidden="true">+</span> Nova tarefa
          </button>
        </div>
      </header>

      {/* Grid assimétrico */}
      <div className="cv-dash-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Cartão Foco do Dia */}
          <article className="cv-focus-card" aria-labelledby="focus-heading">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                marginBottom: "12px",
              }}
            >
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                  color: "var(--cv-accent)",
                }}
              >
                Foco do dia
              </span>
              {todayTasks.length > 0 && (
                <span
                  className="cv-tabular"
                  style={{ fontSize: "0.8125rem", color: "var(--cv-ink-muted)", fontWeight: 600 }}
                >
                  {doneToday} de {todayTasks.length} feitas hoje ({dayProgress}%)
                </span>
              )}
            </div>

            {focusTask ? (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
                <button
                  type="button"
                  className="cv-check"
                  aria-pressed={false}
                  aria-label={`Concluir ${focusTask.title}`}
                  onClick={() => handleToggle(focusTask)}
                >
                  ✓
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h2
                    id="focus-heading"
                    className="cv-display"
                    style={{ margin: "0 0 6px", fontSize: "1.35rem" }}
                  >
                    <span
                      style={{
                        backgroundImage:
                          "linear-gradient(transparent 78%, var(--cv-accent-soft) 78%)",
                        paddingBottom: "2px",
                      }}
                    >
                      {focusTask.title}
                    </span>
                  </h2>
                  {focusTask.description && (
                    <p style={{ margin: "0 0 10px", color: "var(--cv-ink-muted)", fontSize: "0.9375rem" }}>
                      {focusTask.description}
                    </p>
                  )}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                    <PriorityChip priority={focusTask.priority} />
                    {focusTask.category && (
                      <span className="cv-chip cv-chip-baixa">{focusTask.category}</span>
                    )}
                    {focusTask.dueTime && (
                      <span className="cv-tabular small text-muted">
                        até {focusTask.dueTime}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h2
                  id="focus-heading"
                  className="cv-display"
                  style={{ margin: "0 0 6px", fontSize: "1.3rem" }}
                >
                  {tasks.length === 0
                    ? "Seu caderno está em branco — do jeito bom."
                    : "Tudo o que era prioritário já foi resolvido."}
                </h2>
                <p style={{ margin: "0 0 14px", color: "var(--cv-ink-muted)", fontSize: "0.9375rem" }}>
                  {tasks.length === 0
                    ? "Anote uma tarefa simples para dar o primeiro passo sem pressa."
                    : "Aproveite o fôlego ou organize os próximos dias com calma."}
                </p>
                <button
                  type="button"
                  className="th-btn th-btn-outline"
                  style={{ padding: "0 16px" }}
                  onClick={() => setShowNewModal(true)}
                >
                  Anotar tarefa
                </button>
              </div>
            )}
          </article>

          {/* Tarefas de hoje */}
          <article className="th-card p-4" aria-labelledby="today-heading">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <h2 id="today-heading" className="cv-display" style={{ margin: 0, fontSize: "1.2rem" }}>
                Tarefas de hoje
              </h2>
              <span className="cv-chip cv-chip-primary cv-tabular">{todayTasks.length}</span>
            </div>

            {todayTasks.length === 0 ? (
              <p className="text-muted mb-0" style={{ fontSize: "0.9375rem" }}>
                Sem prazos marcados para hoje.{" "}
                <Link to="/calendar" style={{ color: "var(--cv-primary)", fontWeight: 600 }}>
                  Abrir calendário →
                </Link>
              </p>
            ) : (
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                {todayTasks.slice(0, 6).map((task) => {
                  const done = task.status === "concluida";
                  return (
                    <li key={task.id} className="cv-task-row" style={{ opacity: done ? 0.68 : 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                        <button
                          type="button"
                          className="cv-check"
                          aria-pressed={done}
                          aria-label={done ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
                          onClick={() => handleToggle(task)}
                        >
                          ✓
                        </button>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: "0.9375rem",
                              textDecoration: done ? "line-through" : "none",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {task.title}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "var(--cv-ink-muted)" }}>
                            {task.category || "Geral"}
                            {task.dueTime ? ` · às ${task.dueTime}` : ""}
                          </div>
                        </div>
                      </div>
                      <PriorityChip priority={task.priority} />
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          {/* Atrasadas com tom calmo */}
          {overdueTasks.length > 0 && (
            <article
              className="th-card p-4"
              style={{ borderColor: "var(--cv-danger-soft)" }}
              aria-labelledby="overdue-heading"
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
                }}
              >
                <h2
                  id="overdue-heading"
                  className="cv-display"
                  style={{ margin: 0, fontSize: "1.15rem", color: "var(--cv-danger-ink)" }}
                >
                  Tarefas atrasadas ({overdueTasks.length})
                </h2>
                <Link
                  to="/tasks?status=atrasada"
                  style={{ fontSize: "0.82rem", color: "var(--cv-danger-ink)", fontWeight: 600 }}
                >
                  Revisar todas
                </Link>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {overdueTasks.slice(0, 4).map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "10px 12px",
                      borderRadius: "var(--r-sm)",
                      background: "var(--cv-danger-soft)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                      <button
                        type="button"
                        className="cv-check"
                        aria-pressed={false}
                        aria-label={`Concluir tarefa atrasada ${task.title}`}
                        onClick={() => handleToggle(task)}
                      >
                        ✓
                      </button>
                      <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{task.title}</span>
                    </div>
                    <span className="cv-tabular" style={{ fontSize: "0.75rem", color: "var(--cv-danger-ink)" }}>
                      {formatLocalDate(task.dueDate, preferences.dateFormat)}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          )}
        </div>

        {/* Coluna lateral: Indicadores e Ecossistema */}
        <aside style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div className="cv-stats-grid">
            {statItems.map((item) => (
              <button
                key={item.label}
                type="button"
                className="cv-stat-card"
                onClick={() => navigate(item.to)}
              >
                <span className="cv-stat-label">{item.label}</span>
                <span className="cv-display cv-tabular" style={{ fontSize: "1.8rem", fontWeight: 700 }}>
                  {item.value}
                </span>
                <span style={{ fontSize: "0.78rem", color: "var(--cv-ink-muted)" }}>
                  {item.hint}
                </span>
              </button>
            ))}
          </div>

          <article className="th-card p-4">
            <h2 className="cv-display" style={{ margin: "0 0 8px", fontSize: "1.12rem" }}>
              Pulso do computador
            </h2>
            <p style={{ margin: "0 0 14px", fontSize: "0.875rem", color: "var(--cv-ink-muted)" }}>
              {onlineDevices > 0
                ? `${onlineDevices} dispositivo(s) conectados e ${activeAutomations} automação(ões) prontas.`
                : "Conecte seu computador para disparar rotinas locais."}
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <Link
                to="/automations"
                className="th-btn th-btn-outline text-decoration-none"
                style={{ minHeight: "40px", padding: "0 14px", fontSize: "0.85rem" }}
              >
                Automações ({activeAutomations})
              </Link>
              <Link
                to="/devices"
                className="th-btn th-btn-ghost text-decoration-none"
                style={{ minHeight: "40px", padding: "0 12px", fontSize: "0.85rem" }}
              >
                Dispositivos
              </Link>
            </div>
          </article>
        </aside>
      </div>

      <TaskModal
        show={showNewModal}
        onHide={() => setShowNewModal(false)}
        onSave={handleQuickCreate}
        defaultDueDate={toInputDateString(today)}
      />
    </section>
  );
};

export default DashboardPage;
