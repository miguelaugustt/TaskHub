import React from "react";
import { Badge, Button, Card, Col, ListGroup, Row } from "react-bootstrap";
import {
  addDays,
  addMonths,
  format,
  isSameDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { FaCheck, FaChevronLeft, FaChevronRight, FaPlus } from "react-icons/fa";
import type { Task, TaskPriority } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { parseLocalDate, toInputDateString } from "../../utils/date";
import TaskModal from "../../components/Tasks/TaskModal";

const WEEK_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const PRIORITY_COLORS: Record<TaskPriority, { bg: string; label: string }> = {
  baixa: { bg: "secondary", label: "Baixa" },
  media: { bg: "info", label: "Média" },
  alta: { bg: "warning", label: "Alta" },
  urgente: { bg: "danger", label: "Urgente" },
};

const CalendarPage: React.FC = () => {
  const { tasks, addTask, toggleTaskStatus } = useData();
  const { showToast } = useToast();

  const [currentDate, setCurrentDate] = React.useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = React.useState<Date>(
    () => new Date(),
  );
  const [showNewModal, setShowNewModal] = React.useState(false);

  const currentMonth = startOfMonth(currentDate);
  const gridStart = startOfWeek(currentMonth, { weekStartsOn: 0 });
  const today = new Date();

  const calendarDays = React.useMemo(
    () => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)),
    [gridStart],
  );

  const getTasksForDate = React.useCallback(
    (date: Date) =>
      tasks.filter((task) => {
        const parsed = parseLocalDate(task.dueDate);
        return parsed ? isSameDay(parsed, date) : false;
      }),
    [tasks],
  );

  const selectedDayTasks = React.useMemo(
    () => getTasksForDate(selectedDate),
    [getTasksForDate, selectedDate],
  );

  const handleCreateForSelectedDay = (
    taskData: Omit<Task, "id" | "createdAt">,
  ) => {
    addTask(taskData);
    showToast("Tarefa adicionada ao calendário!", "success");
  };

  return (
    <div className="animate-fade-in-down">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="page-title mb-1">Calendário</h1>
          <p className="page-subtitle mb-0">
            Visualize prazos por dia e adicione tarefas diretamente na agenda
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button
            variant="outline-secondary"
            onClick={() => {
              const now = new Date();
              setCurrentDate(now);
              setSelectedDate(now);
            }}
          >
            Hoje
          </Button>
          <Button
            variant="outline-secondary"
            onClick={() => setCurrentDate((prev) => subMonths(prev, 1))}
            aria-label="Mês anterior"
          >
            <FaChevronLeft />
          </Button>
          <Button
            variant="outline-secondary"
            onClick={() => setCurrentDate((prev) => addMonths(prev, 1))}
            aria-label="Próximo mês"
          >
            <FaChevronRight />
          </Button>
          <Button variant="primary" onClick={() => setShowNewModal(true)}>
            <FaPlus className="me-1" /> Nova tarefa
          </Button>
        </div>
      </div>

      <Row className="g-4">
        <Col xs={12} xl={8}>
          <Card>
            <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <h5 className="mb-0 text-capitalize">
                {format(currentDate, "MMMM yyyy", { locale: ptBR })}
              </h5>
              <div className="d-flex gap-2 flex-wrap">
                <Badge bg="secondary">
                  {tasks.filter((t) => t.status === "pendente").length}{" "}
                  pendentes
                </Badge>
                <Badge bg="success">
                  {tasks.filter((t) => t.status === "concluida").length}{" "}
                  concluídas
                </Badge>
                <Badge bg="danger">
                  {tasks.filter((t) => t.status === "atrasada").length}{" "}
                  atrasadas
                </Badge>
              </div>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="th-calendar-weekdays">
                {WEEK_DAYS.map((day) => (
                  <div key={day} className="th-calendar-weekday">
                    {day}
                  </div>
                ))}
              </div>

              <div className="th-calendar-grid">
                {calendarDays.map((date) => {
                  const isCurrentMonth =
                    date.getMonth() === currentMonth.getMonth();
                  const isToday = isSameDay(date, today);
                  const isSelected = isSameDay(date, selectedDate);
                  const dayTasks = getTasksForDate(date);

                  return (
                    <button
                      type="button"
                      key={date.toISOString()}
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
                        <span className="th-calendar-day-num">
                          {date.getDate()}
                        </span>
                        {dayTasks.length > 0 && (
                          <Badge bg="primary" pill>
                            {dayTasks.length}
                          </Badge>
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
                          <small className="text-muted d-block">
                            +{dayTasks.length - 2} mais
                          </small>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12} xl={4}>
          <Card className="h-100">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <div>
                <h5 className="mb-0 text-capitalize">
                  {format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}
                </h5>
                <small className="text-muted text-capitalize">
                  {format(selectedDate, "EEEE", { locale: ptBR })}
                </small>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setShowNewModal(true)}
              >
                <FaPlus />
              </Button>
            </Card.Header>
            <Card.Body>
              {selectedDayTasks.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted mb-3">
                    Nenhuma tarefa agendada para este dia.
                  </p>
                  <Button
                    size="sm"
                    variant="outline-primary"
                    onClick={() => setShowNewModal(true)}
                  >
                    <FaPlus className="me-1" /> Agendar tarefa
                  </Button>
                </div>
              ) : (
                <ListGroup variant="flush">
                  {selectedDayTasks.map((task) => {
                    const done = task.status === "concluida";
                    return (
                      <ListGroup.Item
                        key={task.id}
                        className="d-flex justify-content-between align-items-start gap-2 px-0"
                      >
                        <div className="d-flex align-items-start gap-2">
                          <Button
                            size="sm"
                            variant={done ? "success" : "outline-secondary"}
                            className="th-check-btn mt-1"
                            onClick={() => toggleTaskStatus(task.id)}
                            aria-label={
                              done ? "Reabrir tarefa" : "Concluir tarefa"
                            }
                          >
                            <FaCheck size={10} />
                          </Button>
                          <div>
                            <div
                              className={
                                done
                                  ? "text-decoration-line-through text-muted"
                                  : "fw-semibold"
                              }
                            >
                              {task.title}
                            </div>
                            <small className="text-muted">
                              {task.category}
                              {task.dueTime ? ` • ${task.dueTime}` : ""}
                            </small>
                          </div>
                        </div>
                        <Badge bg={PRIORITY_COLORS[task.priority].bg}>
                          {PRIORITY_COLORS[task.priority].label}
                        </Badge>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <TaskModal
        show={showNewModal}
        onHide={() => setShowNewModal(false)}
        onSave={handleCreateForSelectedDay}
        defaultDueDate={toInputDateString(selectedDate)}
      />
    </div>
  );
};

export default CalendarPage;
