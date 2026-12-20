import React from "react";
import { Button, Col, Form, Modal, Row } from "react-bootstrap";
import type {
  RecurrenceType,
  Task,
  TaskPriority,
  TaskStatus,
} from "../../types";
import { sanitizeMultilineText, sanitizeText } from "../../utils/security";

import { useData } from "../../context/DataContext";
import {
  requestNotificationPermission,
  isNativeMobile,
} from "../../services/nativeMobile";
import { reminderMinutes, reminderTime } from "../../utils/reminders";

const leads = [1, 5, 10, 15, 30, 60, 120, 1440];

interface TaskModalProps {
  show: boolean;
  onHide: () => void;
  onSave: (task: Omit<Task, "id" | "createdAt">, editingId?: string) => void;
  editingTask?: Task | null;
  defaultDueDate?: string;
}

const CATEGORIES = [
  "Trabalho",
  "Projetos",
  "Estudos",
  "Pessoal",
  "Saúde",
  "Finanças",
  "Outros",
];

export const TaskModal: React.FC<TaskModalProps> = ({
  show,
  onHide,
  onSave,
  editingTask,
  defaultDueDate,
}) => {
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<TaskPriority>("media");
  const [status, setStatus] = React.useState<TaskStatus>("pendente");
  const [category, setCategory] = React.useState("Trabalho");
  const [dueDate, setDueDate] = React.useState("");
  const [dueTime, setDueTime] = React.useState("");
  const { preferences } = useData();
  const [lead, setLead] = React.useState(0);
  const reminder = reminderTime({ dueDate, dueTime }, lead);
  const expired = reminder && Date.parse(reminder) <= Date.now();
  const [notes, setNotes] = React.useState("");
  const [isRecurrent, setIsRecurrent] = React.useState(false);
  const [recurrenceType, setRecurrenceType] =
    React.useState<RecurrenceType>("semanal");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!show) return;
    setError(null);
    setLead(editingTask ? reminderMinutes(editingTask) : 0);
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || "");
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setCategory(editingTask.category || "Trabalho");
      setDueDate(editingTask.dueDate || "");
      setDueTime(editingTask.dueTime || "");
      setNotes(editingTask.notes || "");
      setIsRecurrent(Boolean(editingTask.recurrence));
      setRecurrenceType(editingTask.recurrence?.type || "semanal");
    } else {
      setTitle("");
      setDescription("");
      setPriority("media");
      setStatus("pendente");
      setCategory("Trabalho");
      setDueDate(defaultDueDate || "");
      setDueTime("");
      setNotes("");
      setIsRecurrent(false);
      setRecurrenceType("semanal");
    }
  }, [show, editingTask, defaultDueDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, 120);
    if (cleanTitle.length < 2) {
      setError("O título da tarefa deve ter pelo menos 2 caracteres.");
      return;
    }

    if (
      reminder &&
      Date.parse(reminder) <= Date.now() &&
      Date.parse(reminder) !== Date.parse(editingTask?.reminder ?? "")
    ) {
      setError(
        "O horário do aviso já passou. Altere o prazo ou selecione Sem lembrete.",
      );
      return;
    }
    if (
      reminder &&
      !expired &&
      preferences.notifications &&
      !window.taskhubDesktop &&
      !isNativeMobile()
    ) {
      void requestNotificationPermission();
    }

    onSave(
      {
        title: cleanTitle,
        description: sanitizeMultilineText(description, 600) || undefined,
        priority,
        status,
        category: sanitizeText(category, 40) || "Outros",
        dueDate: dueDate || undefined,
        dueTime: dueTime || undefined,
        reminder,
        notes: sanitizeMultilineText(notes, 1000) || undefined,
        recurrence: isRecurrent
          ? { type: recurrenceType, interval: 1 }
          : undefined,
      },
      editingTask?.id,
    );
    onHide();
  };

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton closeLabel="Fechar">
          <Modal.Title>
            {editingTask ? "Editar tarefa" : "Nova tarefa"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <div className="alert alert-danger py-2 mb-3">{error}</div>}

          <Form.Group className="mb-3" controlId="taskTitle">
            <Form.Label>Título *</Form.Label>
            <Form.Control
              type="text"
              placeholder="Ex.: Revisar entrega do projeto"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
              autoFocus
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="taskDescription">
            <Form.Label>Descrição</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              placeholder="Detalhes da tarefa…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={600}
            />
          </Form.Group>

          <Row className="g-3 mb-3">
            <Col xs={12} sm={4}>
              <Form.Group controlId="taskPriority">
                <Form.Label>Prioridade</Form.Label>
                <Form.Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                >
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente</option>
                </Form.Select>
              </Form.Group>
            </Col>

            <Col xs={12} sm={4}>
              <Form.Group controlId="taskStatus">
                <Form.Label>Status</Form.Label>
                <Form.Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                >
                  <option value="pendente">Pendente</option>
                  <option value="em_andamento">Em andamento</option>
                  <option value="concluida">Concluída</option>
                  <option value="atrasada">Atrasada</option>
                  <option value="cancelada">Cancelada</option>
                </Form.Select>
              </Form.Group>
            </Col>

            <Col xs={12} sm={4}>
              <Form.Group controlId="taskCategory">
                <Form.Label>Categoria</Form.Label>
                <Form.Select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col xs={12} sm={6}>
              <Form.Group controlId="taskDueDate">
                <Form.Label>Data de vencimento</Form.Label>
                <Form.Control
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </Form.Group>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Group controlId="taskDueTime">
                <Form.Label>Horário</Form.Label>
                <Form.Control
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                />
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="taskReminder">
            <Form.Label>Lembrete</Form.Label>
            <Form.Select
              value={lead}
              disabled={!dueDate || !dueTime}
              onChange={(e) => setLead(Number(e.target.value))}
              aria-describedby="taskReminderHint"
            >
              <option value={0}>Sem lembrete</option>
              {leads.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes === 1440
                    ? "1 dia"
                    : minutes === 120
                      ? "2 horas"
                      : minutes === 60
                        ? "1 hora"
                        : minutes === 1
                          ? "1 minuto"
                          : minutes + " minutos"}{" "}
                  antes
                </option>
              ))}
              {lead > 0 && !leads.includes(lead) && (
                <option value={lead}>{lead} minutos antes</option>
              )}
            </Form.Select>
            <Form.Text id="taskReminderHint">
              {!dueDate || !dueTime
                ? "Preencha a data e o horário para escolher um lembrete."
                : !preferences.notifications
                  ? "Ative as notificações nas configurações para receber avisos."
                  : expired
                    ? "O horário do aviso já passou. Escolha outra antecedência para receber o lembrete."
                    : reminder
                      ? "Aviso em " +
                        new Date(reminder).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : "Escolha quanto tempo antes do vencimento quer receber o aviso."}
            </Form.Text>
          </Form.Group>

          <Row className="g-3 mb-3 align-items-center">
            <Col xs={12} sm={6}>
              <Form.Check
                type="switch"
                id="taskRecurrent"
                label="Tarefa recorrente"
                checked={isRecurrent}
                onChange={(e) => setIsRecurrent(e.target.checked)}
              />
            </Col>
            {isRecurrent && (
              <Col xs={12} sm={6}>
                <Form.Select
                  aria-label="Frequência de recorrência"
                  value={recurrenceType}
                  onChange={(e) =>
                    setRecurrenceType(e.target.value as RecurrenceType)
                  }
                >
                  <option value="diario">Diária</option>
                  <option value="semanal">Semanal</option>
                  <option value="mensal">Mensal</option>
                  <option value="anual">Anual</option>
                </Form.Select>
              </Col>
            )}
          </Row>

          <Form.Group controlId="taskNotes">
            <Form.Label>Notas adicionais</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              placeholder="Anotações internas…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onHide}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            {editingTask ? "Salvar alterações" : "Criar tarefa"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default TaskModal;
