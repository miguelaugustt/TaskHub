import React from "react";
import { Badge, Button, Card } from "react-bootstrap";
import {
  FaClock,
  FaExclamationTriangle,
  FaRegCalendarCheck,
  FaTasks,
} from "react-icons/fa";
import type { Task } from "../../types";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

interface DesktopTaskCardProps {
  task: Task;
  onToggleComplete: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_COLORS: Record<Task["priority"], string> = {
  baixa: "#6c757d",
  media: "#20c997",
  alta: "#ffc107",
  urgente: "#dc3545",
};

const STATUS_CONFIG: Record<Task["status"], { bg: string; icon: typeof FaClock }> = {
  pendente: { bg: "secondary", icon: FaClock },
  em_andamento: { bg: "primary", icon: FaTasks },
  concluida: { bg: "success", icon: FaRegCalendarCheck },
  atrasada: { bg: "danger", icon: FaExclamationTriangle },
  cancelada: { bg: "dark", icon: FaClock },
};

export const DesktopTaskCard: React.FC<DesktopTaskCardProps> = ({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  const isOverdue = task.status === "atrasada";
  const isCompleted = task.status === "concluida";
  const statusConfig = STATUS_CONFIG[task.status];

  // Calculate overdue time for better UX
  const getOverdueDuration = (): string | null => {
    if (!isOverdue || !task.dueDate) return null;
    try {
      const dueDate = parseISO(task.dueDate);
      const now = new Date();
      const diffMs = now.getTime() - dueDate.getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);
      
      if (diffDays > 0) return `${diffDays} dia${diffDays > 1 ? "s" : ""} atrasado`;
      if (diffHours > 0) return `${diffHours} hora${diffHours > 1 ? "s" : ""} atrasado`;
      return "Atrasado recentemente";
    } catch {
      return "Atrasado";
    }
  };

  return (
    <Card
      className={`th-desktop-task-card h-100 transition-shadow hover-shadow ${
        isOverdue ? "border-ltr-danger" : ""
      }`}
      style={{
        borderLeft: `4px solid ${PRIORITY_COLORS[task.priority]}`,
        background: isOverdue 
          ? "linear-gradient(135deg, #fff5f5 0%, #ffffff 100%)" 
          : "var(--surface, #ffffff)",
        opacity: isCompleted ? 0.75 : 1,
      }}
    >
      <Card.Body className="p-3 d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <h6 className="mb-0 th-task-title">
            {isCompleted && (
              <span className="text-decoration-line-through me-2" title="Concluída">
                ✅
              </span>
            )}
            {task.title}
          </h6>
          <div className="d-flex gap-1">
            <Badge bg={PRIORITY_COLORS[task.priority]} className="th-priority-badge">
              {task.priority === "baixa" && "Baixa"}
              {task.priority === "media" && "Média"}
              {task.priority === "alta" && "Alta"}
              {task.priority === "urgente" && "Urgente"}
            </Badge>
            <Badge bg={statusConfig.bg} className="th-status-badge">
              {task.status === "pendente" && "Pendente"}
              {task.status === "em_andamento" && "Andamento"}
              {task.status === "concluida" && "Concluída"}
              {task.status === "atrasada" && "Atrasada"}
              {task.status === "cancelada" && "Cancelada"}
            </Badge>
          </div>
        </div>

        {task.description && (
          <p className="text-muted small mb-2 th-task-description">
            {task.description}
          </p>
        )}

        {isOverdue && getOverdueDuration() && (
          <div className="th-overdue-alert p-2 mb-2">
            <FaExclamationTriangle className="me-1 text-danger" />
            <strong className="me-1">Atrasado:</strong> {getOverdueDuration()}
          </div>
        )}

        {task.dueDate && (
          <div className="d-flex align-items-center gap-2 mb-2 text-muted small">
            <FaClock size={12} />
            <span>
              Vence em:{" "}
              {format(parseISO(task.dueDate), "dd/MM/yyyy", { locale: ptBR })}
              {task.dueTime && `, às ${task.dueTime}`}
            </span>
          </div>
        )}

        {task.category && (
          <Badge bg={PRIORITY_COLORS[task.priority]} className="mb-2 th-category-pill">
            {task.category}
          </Badge>
        )}

        <div className="d-flex gap-2 mt-auto">
          <Button
            size="sm"
            variant={isCompleted ? "success" : "outline-success"}
            onClick={() => onToggleComplete(task.id)}
            className="flex-grow-1"
          >
            {isCompleted ? "Desfazer" : "Concluir"}
          </Button>
          <Button
            size="sm"
            variant="outline-primary"
            onClick={() => onEdit(task.id)}
          >
            Editar
          </Button>
          <Button
            size="sm"
            variant="outline-danger"
            onClick={() => onDelete(task.id)}
          >
            Excluir
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
};

export default DesktopTaskCard;