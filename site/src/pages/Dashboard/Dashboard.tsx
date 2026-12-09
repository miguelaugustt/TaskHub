import React from "react";
import {
  Badge,
  Button,
  Card,
  Col,
  ProgressBar,
  Row,
  Table,
} from "react-bootstrap";
import { addDays, format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  FaCalendarDay,
  FaChartLine,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaPlus,
  FaRobot,
  FaTasks,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import type { Task } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import {
  getTimeOfDayGreeting,
  parseLocalDate,
  toInputDateString,
} from "../../utils/date";
import TaskModal from "../../components/Tasks/TaskModal";
import OverdueTasksSection from "../../components/Tasks/OverdueTasksSection";

const STATUS_META: Record<Task["status"], { bg: string; label: string }> = {
  pendente: { bg: "secondary", label: "Pendente" },
  em_andamento: { bg: "primary", label: "Em andamento" },
  concluida: { bg: "success", label: "Concluída" },
  cancelada: { bg: "dark", label: "Cancelada" },
  atrasada: { bg: "danger", label: "Atrasada" },
};

const PRIORITY_META: Record<Task["priority"], { bg: string; label: string }> = {
  baixa: { bg: "secondary", label: "Baixa" },
  media: { bg: "info", label: "Média" },
  alta: { bg: "warning", label: "Alta" },
  urgente: { bg: "danger", label: "Urgente" },
};

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { tasks, automations, devices, addTask, toggleTaskStatus } = useData();
  const { showToast } = useToast();
  const [showNewModal, setShowNewModal] = React.useState(false);

  const today = new Date();
  const pendingTasks = tasks.filter((t) => t.status === "pendente");
  const inProgressTasks = tasks.filter((t) => t.status === "em_andamento");
  const completedTasks = tasks.filter((t) => t.status === "concluida");
  const overdueTasks = tasks.filter((t) => t.status === "atrasada");
  const todayTasks = tasks.filter((t) => {
    const d = parseLocalDate(t.dueDate);
    return d ? isSameDay(d, today) : false;
  });

  const productivity =
    tasks.length > 0
      ? Math.round((completedTasks.length / tasks.length) * 100)
      : 0;
  const activeAutomations = automations.filter((a) => a.enabled).length;
  const onlineDevices = devices.filter((d) => d.connected).length;

  const handleQuickCreate = (taskData: Omit<Task, "id" | "createdAt">) => {
    addTask(taskData);
    showToast("Tarefa criada com sucesso!", "success");
  };

  return (
    <div className="animate-fade-in-down">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="page-title mb-1">
            {getTimeOfDayGreeting(today)}, {user?.name || "Usuário"}
          </h1>
          <p className="page-subtitle mb-0">
            {format(today, "EEEE, dd 'de' MMMM", { locale: ptBR })} &bull;{" "}
            {activeAutomations} automação(ões) ativa(s) &bull; {onlineDevices}{" "}
            dispositivo(s) online
          </p>
        </div>
        <div className="d-flex gap-2">
          <Button variant="primary" onClick={() => setShowNewModal(true)}>
            <FaPlus className="me-1" />
            Nova tarefa
          </Button>
          <Link to="/tasks" className="btn btn-outline-secondary">
            Ver todas
          </Link>
        </div>
      </div>

      {/* Cards de Resumo */}
      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} lg={3}>
          <div className="stat-card h-100">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">TOTAL DE TAREFAS</div>
                <div className="stat-card-value">{tasks.length}</div>
              </div>
              <div className="stat-card-icon primary">
                <FaTasks />
              </div>
            </div>
            <small className="text-muted">
              {inProgressTasks.length} em andamento &bull; {pendingTasks.length}{" "}
              pendente(s)
            </small>
          </div>
        </Col>

        <Col xs={12} sm={6} lg={3}>
          <div className="stat-card h-100">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">Concluídas</div>
                <div className="stat-card-value text-success">
                  {completedTasks.length}
                </div>
              </div>
              <div className="stat-card-icon success">
                <FaCheckCircle />
              </div>
            </div>
            <ProgressBar
              now={productivity}
              variant="success"
              style={{ height: "6px" }}
            />
            <small className="text-muted">
              {productivity}% de conclusão geral
            </small>
          </div>
        </Col>

        <Col xs={12} sm={6} lg={3}>
          <div className="stat-card h-100">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">Para hoje</div>
                <div className="stat-card-value text-primary">
                  {todayTasks.length}
                </div>
              </div>
              <div className="stat-card-icon primary">
                <FaCalendarDay />
              </div>
            </div>
            <small className="text-muted">
              {todayTasks.filter((t) => t.status === "concluida").length}{" "}
              concluída(s) hoje
            </small>
          </div>
        </Col>

        <Col xs={12} sm={6} lg={3}>
          <div className="stat-card h-100">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">Atrasadas</div>
                <div className="stat-card-value text-danger">
                  {overdueTasks.length}
                </div>
              </div>
              <div className="stat-card-icon danger">
                <FaExclamationTriangle />
              </div>
            </div>
            <small className="text-muted">
              {overdueTasks.length === 0
                ? "Tudo em dia!"
                : `⚠ ${overdueTasks.length} precisa de atenção`}
            </small>
          </div>
        </Col>
      </Row>

      {/* Tarefas Atrasadas em Destaque */}
      {overdueTasks.length > 0 && (
        <OverdueTasksSection
          tasks={tasks}
          onComplete={toggleTaskStatus}
          onEdit={(id) => console.log('Editar tarefa:', id)}
          onDelete={(id) => console.log('Excluir tarefa:', id)}
          onReschedule={(id) => console.log('Reagendar tarefa:', id)}
        />
      )}

      {/* Tarefas de Hoje + Acesso Rápido */}
      <Row className="g-4 mb-4">
        <Col xs={12} lg={8}>
          <Card className="h-100">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-2">
                <FaClock className="text-primary" />
                <h5 className="mb-0">
                  Tarefas de hoje ({format(today, "dd/MM")})
                </h5>
              </div>
              <Badge bg="primary">{todayTasks.length}</Badge>
            </Card.Header>
            <Card.Body>
              {todayTasks.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted mb-3">
                    Nenhuma tarefa agendada para hoje.
                  </p>
                  <Button
                    size="sm"
                    variant="outline-primary"
                    onClick={() => setShowNewModal(true)}
                  >
                    <FaPlus className="me-1" /> Adicionar para hoje
                  </Button>
                </div>
              ) : (
                <Table responsive hover className="mb-0 align-middle">
                  <thead>
                    <tr>
                      <th style={{ width: "40px" }}></th>
                      <th>Tarefa</th>
                      <th>Prioridade</th>
                      <th>Status</th>
                      <th className="d-none d-md-table-cell">Categoria</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayTasks.slice(0, 6).map((task) => {
                      const done = task.status === "concluida";
                      const isOverdueTask = task.status === "atrasada";
                      return (
                        <tr
                          key={task.id}
                          className={isOverdueTask ? "th-table-overdue" : ""}
                        >
                          <td>
                            <Button
                              size="sm"
                              variant={
                                done || isOverdueTask ? "success" : "outline-secondary"
                              }
                              className="th-check-btn"
                              onClick={() => toggleTaskStatus(task.id)}
                              aria-label={
                                done
                                  ? "Reabrir tarefa"
                                  : isOverdueTask
                                  ? "Concluir tarefa atrasada"
                                  : "Concluir tarefa"
                              }
                              title={
                                done
                                  ? "Reabrir tarefa"
                                  : isOverdueTask
                                  ? "Concluir tarefa atrasada"
                                  : "Marcar como concluída"
                              }
                            >
                              <FaCheck size={10} />
                            </Button>
                          </td>
                          <td>
                            <span
                              className={
                                done
                                  ? "text-decoration-line-through text-muted"
                                  : isOverdueTask
                                  ? "fw-medium text-danger"
                                  : "fw-medium"
                              }
                            >
                              {task.title}
                            </span>
                            {task.dueTime && (
                              <small className="d-block text-muted">
                                às {task.dueTime}
                              </small>
                            )}
                          </td>
                          <td>
                            <Badge bg={PRIORITY_META[task.priority].bg}>
                              {PRIORITY_META[task.priority].label}
                            </Badge>
                          </td>
                          <td>
                            <Badge bg={STATUS_META[task.status].bg}>
                              {STATUS_META[task.status].label}
                            </Badge>
                          </td>
                          <td className="d-none d-md-table-cell">
                            <span className="th-category-pill">
                              {task.category}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12} lg={4}>
          <Card className="h-100">
            <Card.Header className="d-flex align-items-center gap-2">
              <FaChartLine className="text-primary" />
              <h5 className="mb-0">Resumo do Ecossistema</h5>
            </Card.Header>
            <Card.Body className="d-flex flex-column justify-content-between gap-3">
              <div className="th-mini-panel">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-medium d-flex align-items-center gap-2">
                    <FaRobot className="text-primary" /> Automações
                  </span>
                  <Badge bg="success">{activeAutomations} ativas</Badge>
                </div>
                <small className="text-muted d-block mb-2">
                  {automations.length} script(s) cadastrado(s)
                </small>
                <Link
                  to="/automations"
                  className="small text-decoration-none fw-medium"
                >
                  Gerenciar automações →
                </Link>
              </div>

              <div className="th-mini-panel">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-medium">Dispositivos</span>
                  <Badge bg={onlineDevices > 0 ? "success" : "secondary"}>
                    {onlineDevices}/{devices.length} online
                  </Badge>
                </div>
                <small className="text-muted d-block mb-2">
                  Principal:{" "}
                  {devices.find((d) => d.type === "master")?.name ||
                    "Não definido"}
                </small>
                <Link
                  to="/devices"
                  className="small text-decoration-none fw-medium"
                >
                  Ver dispositivos →
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Próximos 7 dias */}
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Próximos 7 dias</h5>
          <Link to="/calendar" className="small text-decoration-none fw-medium">
            Abrir calendário completo →
          </Link>
        </Card.Header>
        <Card.Body>
          <div className="th-week-strip">
            {Array.from({ length: 7 }).map((_, idx) => {
              const day = addDays(today, idx);
              const dayTasks = tasks.filter((t) => {
                const d = parseLocalDate(t.dueDate);
                return d ? isSameDay(d, day) : false;
              });
              const isTodayCard = idx === 0;
              return (
                <Link
                  key={day.toISOString()}
                  to="/calendar"
                  className={`th-week-day-card text-decoration-none ${isTodayCard ? "is-today" : ""}`}
                >
                  <span className="th-week-day-name">
                    {isTodayCard
                      ? "HOJE"
                      : format(day, "EEE", { locale: ptBR }).toUpperCase()}
                  </span>
                  <span className="th-week-day-num">
                    {format(day, "dd/MM")}
                  </span>
                  <Badge
                    bg={
                      dayTasks.length > 0
                        ? dayTasks.some((t) => t.status === "atrasada")
                          ? "danger"
                          : "primary"
                        : "secondary"
                    }
                  >
                    {dayTasks.length}{" "}
                    {dayTasks.length === 1 ? "tarefa" : "tarefas"}
                  </Badge>
                </Link>
              );
            })}
          </div>
        </Card.Body>
      </Card>

      <TaskModal
        show={showNewModal}
        onHide={() => setShowNewModal(false)}
        onSave={handleQuickCreate}
        defaultDueDate={toInputDateString(today)}
      />
    </div>
  );
};

export default DashboardPage;
