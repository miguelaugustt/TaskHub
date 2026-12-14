import React from "react";
import { Badge, Button, Card, ListGroup } from "react-bootstrap";
import {
  FaClock,
  FaExclamationTriangle,
  FaRedo,
  FaTrash,
} from "react-icons/fa";
import type { Task } from "../../types";
import { format, parseISO, differenceInHours, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";

interface OverdueTasksSectionProps {
  tasks: Task[];
  onComplete: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onReschedule: (id: string) => void;
}

const PRIORITY_BG: Record<Task["priority"], string> = {
  baixa: "secondary",
  media: "info",
  alta: "warning",
  urgente: "danger",
};

export const OverdueTasksSection: React.FC<OverdueTasksSectionProps> = ({
  tasks,
  onComplete,
  onEdit: _onEdit,
  onDelete,
  onReschedule,
}) => {
  const overdueTasks = tasks.filter(t => t.status === "atrasada");

  if (overdueTasks.length === 0) {
    return null;
  }

  const calculateOverdueTime = (task: Task): string => {
    if (!task.dueDate) return "data indefinida";
    
    try {
      const now = new Date();
      let targetDate = parseISO(task.dueDate);
      
      // Se tem horário, usar; senão, considerar fim do dia
      if (task.dueTime) {
        const [hours, minutes] = task.dueTime.split(":").map(Number);
        targetDate = new Date(task.dueDate);
        targetDate.setHours(hours, minutes, 0, 0);
      } else {
        targetDate.setHours(23, 59, 59, 999);
      }

      const days = differenceInDays(now, targetDate);
      const hours = Math.abs(differenceInHours(now, targetDate));
      
      if (days > 0) return `${days} dia${days > 1 ? "s" : ""} atrasado`;
      if (hours > 0) return `${hours} hora${hours > 1 ? "s" : ""} atrasado`;
      return "Atrasado recentemente";
    } catch {
      return "em atraso";
    }
  };

  return (
    <Card className="mb-4 th-overdue-card">
      <Card.Header className="th-overdue-header d-flex align-items-center gap-2">
        <FaExclamationTriangle size={20} />
        <h5 className="mb-0">Tarefas Atrasadas ({overdueTasks.length})</h5>
      </Card.Header>
      <Card.Body className="p-0">
        <ListGroup variant="flush">
          {overdueTasks.map((task) => (
            <ListGroup.Item
              key={task.id}
              className="d-flex justify-content-between align-items-start px-3 py-2 th-overdue-item"
            >
              <div className="me-3">
                <h6 className="mb-1 fw-medium">{task.title}</h6>
                {task.dueDate && (
                  <small className="text-muted">
                    Vencimento: {format(parseISO(task.dueDate), "dd/MM/yyyy", { locale: ptBR })}
                    {task.dueTime && `, às ${task.dueTime}`}
                    {" — "}
                    <span className="text-danger fw-medium">
                      {calculateOverdueTime(task)}
                    </span>
                  </small>
                )}
                {task.category && (
                  <div>
                    <Badge bg={PRIORITY_BG[task.priority]} className="mt-1">
                      {task.category}
                    </Badge>
                  </div>
                )}
              </div>
              <div className="d-flex gap-2">
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => onComplete(task.id)}
                  title="Marcar como concluída"
                >
                  <FaRedo />
                </Button>
                <Button
                  size="sm"
                  variant="outline-primary"
                  onClick={() => onReschedule(task.id)}
                  title="Reagendar"
                >
                  <FaClock />
                </Button>
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => onDelete(task.id)}
                  title="Excluir"
                >
                  <FaTrash />
                </Button>
              </div>
            </ListGroup.Item>
          ))}
        </ListGroup>
      </Card.Body>
    </Card>
  );
};

export default OverdueTasksSection;