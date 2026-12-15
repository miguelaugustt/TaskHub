import EmptyArt from "../../components/Brand/EmptyArt";
import {FiChevronLeft,FiChevronRight,FiPlus} from "react-icons/fi";
import React from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  isSameDay,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Task } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { parseLocalDate, toInputDateString } from "../../utils/date";
import PriorityChip from "../../components/CadernoVivo/PriorityChip";
import TaskModal from "../../components/Tasks/TaskModal";

const WEEK_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
type CalendarView = "month" | "week" | "day";

const CalendarPage: React.FC = () => {
  const { tasks, addTask, toggleTaskStatus } = useData();
  const { showToast } = useToast();

  const [view, setView] = React.useState<CalendarView>("month");
  const [currentDate, setCurrentDate] = React.useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = React.useState<Date>(() => new Date());
  const [showNewModal, setShowNewModal] = React.useState(false);

  const currentMonth = startOfMonth(currentDate);
  const gridStart = startOfWeek(currentMonth, { weekStartsOn: 0 });
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
  const today = new Date();

  const calendarDays = React.useMemo(
    () => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)),
    [gridStart],
  );

  const weekDays = React.useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const getTasksForDate = React.useCallback(
    (date: Date) =>
      tasks.filter((task) => {
        const parsed = parseLocalDate(task.dueDate);
        return parsed ? isSameDay(parsed, date) : false;
      }),
    [tasks],
  );

  const selectedDayTasks = React.useMemo(() => {
    const list = getTasksForDate(selectedDate);
    return [...list].sort((a, b) => (a.dueTime || "99:99").localeCompare(b.dueTime || "99:99"));
  }, [getTasksForDate, selectedDate]);

  const handlePrev = () => {
    if (view === "month") setCurrentDate((d) => subMonths(d, 1));
    else if (view === "week") setCurrentDate((d) => subWeeks(d, 1));
    else {
      const next = addDays(selectedDate, -1);
      setSelectedDate(next);
      setCurrentDate(next);
    }
  };

  const handleNext = () => {
    if (view === "month") setCurrentDate((d) => addMonths(d, 1));
    else if (view === "week") setCurrentDate((d) => addWeeks(d, 1));
    else {
      const next = addDays(selectedDate, 1);
      setSelectedDate(next);
      setCurrentDate(next);
    }
  };

  const handleCreateForSelectedDay = (taskData: Omit<Task, "id" | "createdAt">) => {
    addTask(taskData);
    showToast("Anotado no calendário.", "success");
  };

  return (
    <section className="animate-fade-in-down" aria-labelledby="cal-title">
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: "16px",
          marginBottom: "22px",
        }}
      >
        <div>
          <h1 id="cal-title" className="page-title">
            Calendário
          </h1>
          <p className="page-subtitle mt-1">
            Planeje suas tarefas por mês, semana ou dia.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <div
            role="group"
            aria-label="Visualização do calendário"
            style={{
              display: "inline-flex",
              background: "var(--cv-surface-soft)",
              padding: "4px",
              borderRadius: "var(--r-sm)",
              border: "1px solid var(--cv-border)",
            }}
          >
            {([
              ["month", "Mês"],
              ["week", "Semana"],
              ["day", "Dia"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setView(key)}
                className="th-btn"
                style={{
                  minHeight: "36px",
                  padding: "0 12px",
                  border: "none",
                  background: view === key ? "var(--cv-surface)" : "transparent",
                  color: view === key ? "var(--cv-ink)" : "var(--cv-ink-muted)",
                  boxShadow: view === key ? "var(--sh-sm)" : "none",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="th-btn th-btn-outline"
            style={{ padding: "0 14px" }}
            onClick={() => {
              const now = new Date();
              setCurrentDate(now);
              setSelectedDate(now);
            }}
          >
            Hoje
          </button>

          <button
            type="button"
            className="th-btn th-btn-accent"
            style={{ padding: "0 16px" }}
            onClick={() => setShowNewModal(true)}
          >
            <FiPlus/> Agendar
          </button>
        </div>
      </header>

      <div className="cv-calendar-split">
        {/* Visão Mês / Semana */}
        {view !== "day" && (
          <div className="th-card p-3">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <h2 className="cv-display sentence-case" style={{ margin: 0, fontSize: "1.25rem" }}>
                {format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })}
              </h2>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="th-btn th-btn-ghost"
                  style={{ minHeight: "38px", padding: "0 12px" }}
                  onClick={handlePrev}
                  aria-label="Período anterior"
                >
                  <FiChevronLeft size={19}/>
                </button>
                <button
                  type="button"
                  className="th-btn th-btn-ghost"
                  style={{ minHeight: "38px", padding: "0 12px" }}
                  onClick={handleNext}
                  aria-label="Próximo período"
                >
                  <FiChevronRight size={19}/>
                </button>
              </div>
            </div>

            {view === "month" ? (
              <div style={{ borderRadius: "var(--r-md)", overflow: "hidden", border: "1px solid var(--cv-border)" }}>
                <div className="th-calendar-weekdays">
                  {WEEK_DAYS.map((day) => (
                    <div key={day} className="th-calendar-weekday">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="th-calendar-grid">
                  {calendarDays.map((date) => {
                    const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                    const isToday = isSameDay(date, today);
                    const isSelected = isSameDay(date, selectedDate);
                    const dayTasks = getTasksForDate(date);

                    return (
                      <button
                        type="button"
                        key={date.toISOString()}
                        aria-label={format(date,"EEEE, d 'de' MMMM",{locale:ptBR}) + ", " + dayTasks.length + (dayTasks.length === 1 ? " tarefa" : " tarefas")}
                        aria-pressed={isSelected}
                        aria-current={isToday?"date":undefined}
                        onClick={() => setSelectedDate(date)}
                        className={[
                          "th-calendar-cell",
                          !isCurrentMonth ? "is-outside" : "",
                          isToday ? "is-today" : "",
                          isSelected ? "is-selected" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <div className="d-flex justify-content-between align-items-center w-100 mb-1">
                          <span className="th-calendar-day-num cv-tabular">{date.getDate()}</span>
                          {dayTasks.length > 0 && (
                            <span className="cv-chip cv-chip-primary cv-tabular" style={{ padding: "1px 6px", fontSize: "0.7rem" }}>
                              {dayTasks.length}
                            </span>
                          )}
                        </div>
                        <div className="th-calendar-events">
                          {dayTasks.slice(0, 2).map((task) => (
                            <div
                              key={task.id}
                              className={`th-calendar-event priority-${task.priority} ${
                                task.status === "concluida" ? "is-done" : ""
                              }`}
                              title={task.title}
                            >
                              {task.title}
                            </div>
                          ))}
                          {dayTasks.length > 2 && (
                            <span className="text-muted small cv-tabular">
                              +{dayTasks.length - 2}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "10px" }}>
                {weekDays.map((date) => {
                  const isToday = isSameDay(date, today);
                  const isSelected = isSameDay(date, selectedDate);
                  const dayTasks = getTasksForDate(date);
                  return (
                    <button
                      type="button"
                      key={date.toISOString()}
                      aria-label={format(date,"EEEE, d 'de' MMMM",{locale:ptBR}) + ", " + dayTasks.length + (dayTasks.length === 1 ? " tarefa" : " tarefas")}
                        aria-pressed={isSelected}
                        aria-current={isToday?"date":undefined}
                        onClick={() => setSelectedDate(date)}
                      className="th-card p-3"
                      style={{
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: isSelected ? "var(--cv-primary)" : undefined,
                        background: isSelected ? "var(--cv-primary-soft)" : undefined,
                      }}
                    >
                      <div style={{ fontSize: "0.75rem", color: isToday ? "var(--cv-accent)" : "var(--cv-ink-muted)", fontWeight: 700, textTransform: "uppercase" }}>
                        {format(date, "EEE", { locale: ptBR })}
                      </div>
                      <div className="cv-display cv-tabular" style={{ fontSize: "1.4rem", fontWeight: 700, margin: "2px 0 6px" }}>
                        {date.getDate()}
                      </div>
                      <span className="small text-muted cv-tabular">
                        {dayTasks.length} {dayTasks.length===1?"tarefa":"tarefas"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Agenda Diária (Linha do tempo visual) */}
        <article
          className="th-card p-4"
          style={view === "day" ? { gridColumn: "1 / -1" } : undefined}
          aria-labelledby="agenda-heading"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "12px",
              marginBottom: "18px",
            }}
          >
            <div>
              <h2 id="agenda-heading" className="cv-display" style={{ margin: 0, fontSize: "1.25rem" }}>
                {format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}
              </h2>
              <p className="text-muted small mb-0 sentence-case">
                {format(selectedDate, "EEEE", { locale: ptBR })} · Agenda do dia
              </p>
            </div>
            {view === "day" && (
              <div style={{ display: "flex", gap: "6px" }}>
                <button type="button" className="th-btn th-btn-ghost" style={{ minHeight: "36px", padding: "0 10px" }} onClick={handlePrev} aria-label="Dia anterior">
                  <FiChevronLeft size={19}/>
                </button>
                <button type="button" className="th-btn th-btn-ghost" style={{ minHeight: "36px", padding: "0 10px" }} onClick={handleNext} aria-label="Próximo dia">
                  <FiChevronRight size={19}/>
                </button>
              </div>
            )}
          </div>

          {selectedDayTasks.length === 0 ? (
            <div className="text-center py-4">
              <EmptyArt kind="calendar"/>
              <p className="cv-display mb-1" style={{ fontSize: "1.1rem" }}>
                Dia livre de prazos
              </p>
              <p className="text-muted small mb-3">
                Nenhuma tarefa agendada para esta data.
              </p>
              <button
                type="button"
                className="th-btn th-btn-outline"
                style={{ padding: "0 16px" }}
                onClick={() => setShowNewModal(true)}
              >
                Agendar tarefa
              </button>
            </div>
          ) : (
            <div>
              {selectedDayTasks.map((task) => {
                const done = task.status === "concluida";
                return (
                  <div key={task.id} className="cv-timeline-item">
                    <span className="cv-timeline-dot" aria-hidden="true" />
                    <div className="cv-task-row">
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                        <button
                          type="button"
                          className="cv-check"
                          aria-pressed={done}
                          aria-label={done ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
                          onClick={() => toggleTaskStatus(task.id)}
                        >
                          ✓
                        </button>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: "0.9375rem", textDecoration: done ? "line-through" : "none" }}>
                            {task.title}
                          </div>
                          <div className="cv-tabular" style={{ fontSize: "0.78rem", color: "var(--cv-ink-muted)" }}>
                            {task.dueTime ? `às ${task.dueTime}` : "Sem horário fixo"} · {task.category || "Geral"}
                          </div>
                        </div>
                      </div>
                      <PriorityChip priority={task.priority} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>

      <TaskModal
        show={showNewModal}
        onHide={() => setShowNewModal(false)}
        onSave={handleCreateForSelectedDay}
        defaultDueDate={toInputDateString(selectedDate)}
      />
    </section>
  );
};

export default CalendarPage;
