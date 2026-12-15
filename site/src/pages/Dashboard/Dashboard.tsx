import {
  FiAlertCircle,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiChevronRight,
  FiList,
  FiMonitor,
  FiPlus,
  FiTarget,
  FiZap,
} from "react-icons/fi";
import "./dashboard.css";
import React from "react";
import { Link } from "react-router-dom";
import { addDays, format, isSameDay, startOfWeek } from "date-fns";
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

  const {
    tasks,
    automations,
    devices,
    preferences,
    addTask,
    toggleTaskStatus,
  } = useData();
  const { showToast } = useToast();
  const [newDueDate, setNewDueDate] = React.useState<string | null>(null);

  const today = new Date();
  const pendingTasks = tasks.filter(
    (t) => t.status === "pendente" || t.status === "em_andamento",
  );
  const completedTasks = tasks.filter((t) => t.status === "concluida");
  const overdueTasks = tasks.filter((t) => t.status === "atrasada");
  const [selectedDay, setSelectedDay] = React.useState<Date | null>(null);
  const day = selectedDay ?? today;
  const week = startOfWeek(today, { weekStartsOn: 0 });
  const tasksFor = (date: Date) =>
    tasks.filter((t) => {
      const d = parseLocalDate(t.dueDate);
      return d && t.status !== "cancelada" && isSameDay(d, date);
    });

  const todayTasks = tasksFor(today);
  const agenda = tasksFor(day).sort((a, b) =>
    (a.dueTime || "99:99").localeCompare(b.dueTime || "99:99"),
  );
  const activeAutomations = automations.filter((a) => a.enabled).length;
  const deviceCount = devices.length;
  const doneToday = todayTasks.filter((t) => t.status === "concluida").length;
  const dayProgress =
    todayTasks.length > 0
      ? Math.round((doneToday / todayTasks.length) * 100)
      : 0;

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
      showToast(`"${task.title}" concluída.`, "success");
    }
  };

  const handleQuickCreate = (taskData: Omit<Task, "id" | "createdAt">) => {
    addTask(taskData);
    showToast("Tarefa criada.", "success");
  };

  const summaries = [
    {
      label: "Total de tarefas",
      count: tasks.length,
      icon: FiList,
      to: "/tasks",
    },
    {
      label: "Para hoje",
      count: todayTasks.length,
      icon: FiCalendar,
      to: "/calendar",
    },
    {
      label: "Concluídas",
      count: completedTasks.length,
      icon: FiCheckCircle,
      to: "/tasks?status=concluida",
    },
    {
      label: "Atrasadas",
      count: overdueTasks.length,
      icon: FiAlertCircle,
      to: "/tasks?status=atrasada",
    },
  ];

  const taskRow = (task: Task) => {
    const done = task.status === "concluida";
    return (
      <li className="agenda-row" key={task.id}>
        <button
          type="button"
          className="cv-check"
          aria-pressed={done}
          aria-label={(done ? "Reabrir " : "Concluir ") + task.title}
          onClick={() => handleToggle(task)}
        >
          ✓
        </button>
        <div>
          <strong>{task.title}</strong>
          <small>
            {[
              task.category || "Geral",
              task.status === "atrasada" &&
                formatLocalDate(task.dueDate, preferences.dateFormat),
              task.dueTime,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
        <PriorityChip priority={task.priority} />
      </li>
    );
  };
  const openNew = () => setNewDueDate(toInputDateString(today));
  return (
    <section
      className="overview animate-fade-in-down"
      aria-labelledby="dash-greeting"
    >
      <header>
        <div>
          <h1 className="page-title" id="dash-greeting">
            {getTimeOfDayGreeting(today)},{" "}
            {user?.name?.split(" ")[0] || "visitante"}!
          </h1>
          <p className="page-subtitle mt-2">
            {format(today, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <button
          type="button"
          className="th-btn th-btn-primary"
          onClick={openNew}
        >
          <FiPlus size={18} /> Nova tarefa
        </button>
      </header>
      <div className="summary-strip th-card">
        {summaries.map(({ label, count, icon: Icon, to }) => (
          <Link key={label} to={to}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
            <strong>{count}</strong>
          </Link>
        ))}
      </div>
      <div className="overview-grid">
        <div>
          <article className="focus-banner">
            <span>
              <FiTarget /> Foco do dia
            </span>
            {focusTask ? (
              <>
                <h2>{focusTask.title}</h2>
                {focusTask.description && <p>{focusTask.description}</p>}
                <div className="focus-actions">
                  <button type="button" onClick={() => handleToggle(focusTask)}>
                    <FiCheckCircle /> Concluir
                  </button>
                  <PriorityChip priority={focusTask.priority} />
                  <small>
                    {[focusTask.category, focusTask.dueTime]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </div>
              </>
            ) : (
              <>
                <h2>{tasks.length ? "Tudo em dia!" : "Por onde começar?"}</h2>
                <p>
                  {tasks.length
                    ? "Você está sem pendências. Aproveite para planejar a semana."
                    : "Crie sua primeira tarefa e acompanhe aqui a sua prioridade."}
                </p>
                <button type="button" onClick={openNew}>
                  <FiPlus />{" "}
                  {tasks.length ? "Adicionar tarefa" : "Criar primeira tarefa"}
                </button>
              </>
            )}
          </article>
          <article className="th-card agenda">
            <header>
              <h2>
                {isSameDay(day, today)
                  ? "Tarefas de hoje"
                  : format(day, "d 'de' MMMM", { locale: ptBR })}
              </h2>
              <Link to="/tasks">
                Ver todas <FiArrowRight />
              </Link>
            </header>
            <div className="week-strip">
              {Array.from({ length: 7 }, (_, i) => {
                const date = addDays(week, i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedDay(date)}
                    aria-pressed={isSameDay(day, date)}
                    aria-current={isSameDay(today, date) ? "date" : undefined}
                    aria-label={format(date, "EEEE, d 'de' MMMM", {
                      locale: ptBR,
                    })}
                  >
                    {format(date, "EEEE", { locale: ptBR }).slice(0, 3)}
                    <strong>{date.getDate()}</strong>
                  </button>
                );
              })}
            </div>
            {agenda.length ? (
              <ul>{agenda.map(taskRow)}</ul>
            ) : (
              <p className="agenda-free">
                Nenhuma tarefa para{" "}
                {isSameDay(day, today) ? "hoje" : "este dia"}.
              </p>
            )}
            <button
              type="button"
              className="add-line"
              onClick={() => setNewDueDate(toInputDateString(day))}
            >
              <FiPlus /> Adicionar tarefa
            </button>
          </article>
          {overdueTasks.length > 0 && (
            <article className="th-card agenda">
              <header>
                <h2>Atrasadas ({overdueTasks.length})</h2>
                <Link to="/tasks?status=atrasada">
                  Revisar <FiArrowRight />
                </Link>
              </header>
              <ul>{overdueTasks.slice(0, 4).map(taskRow)}</ul>
            </article>
          )}
        </div>
        <aside>
          <article className="th-card day-progress">
            <h2>Progresso de hoje</h2>
            <div className="progress-dial">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="52" />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  pathLength="100"
                  strokeDasharray={dayProgress + " 100"}
                  strokeLinecap={dayProgress ? "round" : "butt"}
                />
              </svg>
              <strong>{dayProgress}%</strong>
            </div>
            <p>
              {todayTasks.length
                ? `${doneToday} de ${todayTasks.length} ${todayTasks.length === 1 ? "concluída" : "concluídas"}`
                : "Sem tarefas para hoje"}
            </p>
            <Link to="/calendar">
              Abrir calendário <FiArrowRight />
            </Link>
          </article>
          <article className="th-card shortcuts">
            <h2>Meu espaço</h2>
            <Link to="/automations">
              <FiZap />
              <span>
                Automações
                <small>
                  {activeAutomations}{" "}
                  {activeAutomations === 1 ? "ativa" : "ativas"}
                </small>
              </span>
              <FiChevronRight />
            </Link>
            <Link to="/devices">
              <FiMonitor />
              <span>
                Dispositivos
                <small>
                  {deviceCount}{" "}
                  {deviceCount === 1 ? "cadastrado" : "cadastrados"}
                </small>
              </span>
              <FiChevronRight />
            </Link>
          </article>
        </aside>
      </div>
      <TaskModal
        show={newDueDate !== null}
        onHide={() => setNewDueDate(null)}
        onSave={handleQuickCreate}
        defaultDueDate={newDueDate ?? undefined}
      />
    </section>
  );
};
export default DashboardPage;
