import React from "react";
import {
  Badge,
  Button,
  Card,
  Col,
  Form,
  InputGroup,
  Modal,
  Row,
  Table,
} from "react-bootstrap";
import { FaCheck, FaEdit, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import type { Task, TaskPriority, TaskStatus } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { formatLocalDate, parseLocalDate } from "../../utils/date";
import TaskModal from "../../components/Tasks/TaskModal";

const STATUS_META: Record<TaskStatus, { bg: string; label: string }> = {
  pendente: { bg: "secondary", label: "Pendente" },
  em_andamento: { bg: "primary", label: "Em andamento" },
  concluida: { bg: "success", label: "Concluída" },
  cancelada: { bg: "dark", label: "Cancelada" },
  atrasada: { bg: "danger", label: "Atrasada" },
};

const PRIORITY_META: Record<
  TaskPriority,
  { bg: string; label: string; weight: number }
> = {
  baixa: { bg: "secondary", label: "Baixa", weight: 1 },
  media: { bg: "info", label: "Média", weight: 2 },
  alta: { bg: "warning", label: "Alta", weight: 3 },
  urgente: { bg: "danger", label: "Urgente", weight: 4 },
};

const TasksPage: React.FC = () => {
  const {
    tasks,
    preferences,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
  } = useData();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState<TaskStatus | "todos">(
    "todos",
  );
  const [filterPriority, setFilterPriority] = React.useState<
    TaskPriority | "todos"
  >("todos");
  const [filterCategory, setFilterCategory] = React.useState<string>("todas");
  const [sortBy, setSortBy] = React.useState<"dueDate" | "priority" | "title">(
    "dueDate",
  );

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = React.useState<Task | null>(null);

  const categories = React.useMemo(
    () =>
      Array.from(new Set(tasks.map((t) => t.category).filter(Boolean))).sort(),
    [tasks],
  );

  const filteredTasks = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const list = tasks.filter((task) => {
      const matchesSearch =
        !term ||
        task.title.toLowerCase().includes(term) ||
        (task.description?.toLowerCase().includes(term) ?? false) ||
        task.category.toLowerCase().includes(term);
      const matchesStatus =
        filterStatus === "todos" || task.status === filterStatus;
      const matchesPriority =
        filterPriority === "todos" || task.priority === filterPriority;
      const matchesCategory =
        filterCategory === "todas" || task.category === filterCategory;
      return (
        matchesSearch && matchesStatus && matchesPriority && matchesCategory
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "priority") {
        return (
          PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight
        );
      }
      if (sortBy === "title") {
        return a.title.localeCompare(b.title, "pt-BR");
      }
      const dateA =
        parseLocalDate(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const dateB =
        parseLocalDate(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return dateA - dateB;
    });
  }, [tasks, searchTerm, filterStatus, filterPriority, filterCategory, sortBy]);

  const handleOpenNew = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSaveTask = (
    taskData: Omit<Task, "id" | "createdAt">,
    editingId?: string,
  ) => {
    if (editingId) {
      updateTask(editingId, taskData);
      showToast("Tarefa atualizada com sucesso!", "success");
    } else {
      addTask(taskData);
      showToast("Tarefa criada com sucesso!", "success");
    }
  };

  const handleConfirmDelete = () => {
    if (!taskToDelete) return;
    deleteTask(taskToDelete.id);
    showToast(`Tarefa "${taskToDelete.title}" removida.`, "info");
    setTaskToDelete(null);
  };

  return (
    <div className="animate-fade-in-down">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="page-title mb-1">Minhas Tarefas</h1>
          <p className="page-subtitle mb-0">
            Organize prioridades, prazos e recorrências em um só lugar
          </p>
        </div>
        <Button variant="primary" onClick={handleOpenNew}>
          <FaPlus className="me-1" />
          Nova tarefa
        </Button>
      </div>

      {/* Filtros e ordenação */}
      <Card className="mb-4">
        <Card.Body>
          <Row className="g-3">
            <Col xs={12} lg={4}>
              <InputGroup>
                <InputGroup.Text>
                  <FaSearch aria-hidden="true" />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Buscar por título, descrição ou categoria..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Buscar tarefas"
                />
              </InputGroup>
            </Col>

            <Col xs={6} md={4} lg={2}>
              <Form.Select
                aria-label="Filtrar por status"
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as TaskStatus | "todos")
                }
              >
                <option value="todos">Todos os status</option>
                <option value="pendente">Pendentes</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluida">Concluídas</option>
                <option value="atrasada">Atrasadas</option>
                <option value="cancelada">Canceladas</option>
              </Form.Select>
            </Col>

            <Col xs={6} md={4} lg={2}>
              <Form.Select
                aria-label="Filtrar por prioridade"
                value={filterPriority}
                onChange={(e) =>
                  setFilterPriority(e.target.value as TaskPriority | "todos")
                }
              >
                <option value="todos">Todas prioridades</option>
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </Form.Select>
            </Col>

            <Col xs={6} md={4} lg={2}>
              <Form.Select
                aria-label="Filtrar por categoria"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="todas">Todas categorias</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Form.Select>
            </Col>

            <Col xs={6} md={12} lg={2}>
              <Form.Select
                aria-label="Ordenar tarefas"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "dueDate" | "priority" | "title")
                }
              >
                <option value="dueDate">Ordenar: Prazo</option>
                <option value="priority">Ordenar: Prioridade</option>
                <option value="title">Ordenar: Título</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Tabela de Tarefas */}
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <span>
            <strong>{filteredTasks.length}</strong> tarefa(s) encontrada(s)
          </span>
          {(searchTerm ||
            filterStatus !== "todos" ||
            filterPriority !== "todos" ||
            filterCategory !== "todas") && (
            <Button
              variant="link"
              size="sm"
              className="text-decoration-none p-0"
              onClick={() => {
                setSearchTerm("");
                setFilterStatus("todos");
                setFilterPriority("todos");
                setFilterCategory("todas");
              }}
            >
              Limpar filtros
            </Button>
          )}
        </Card.Header>
        <Card.Body className="p-0">
          {filteredTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">✅</div>
              <h5 className="empty-state-title">Nenhuma tarefa encontrada</h5>
              <p className="empty-state-text mb-3">
                Crie uma nova tarefa ou ajuste os filtros selecionados.
              </p>
              <Button variant="primary" size="sm" onClick={handleOpenNew}>
                <FaPlus className="me-1" /> Nova tarefa
              </Button>
            </div>
          ) : (
            <Table responsive hover className="mb-0 align-middle">
              <thead>
                <tr>
                  <th style={{ width: "48px" }}></th>
                  <th>Título</th>
                  <th className="d-none d-md-table-cell">Descrição</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                  <th className="d-none d-lg-table-cell">Categoria</th>
                  <th className="d-none d-lg-table-cell">Vencimento</th>
                  <th className="text-end">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => {
                  const done = task.status === "concluida";
                  return (
                    <tr key={task.id}>
                      <td className="text-center">
                        <Button
                          size="sm"
                          variant={done ? "success" : "outline-secondary"}
                          className="th-check-btn"
                          onClick={() => toggleTaskStatus(task.id)}
                          aria-label={
                            done ? "Reabrir tarefa" : "Concluir tarefa"
                          }
                          title={
                            done ? "Reabrir tarefa" : "Marcar como concluída"
                          }
                        >
                          <FaCheck size={10} />
                        </Button>
                      </td>
                      <td>
                        <div
                          className={
                            done
                              ? "text-decoration-line-through text-muted fw-medium"
                              : "fw-semibold"
                          }
                        >
                          {task.title}
                        </div>
                        {task.recurrence && (
                          <Badge bg="info" className="mt-1">
                            Recorrente ({task.recurrence.type})
                          </Badge>
                        )}
                      </td>
                      <td className="d-none d-md-table-cell text-muted">
                        {task.description
                          ? task.description.length > 55
                            ? `${task.description.slice(0, 55)}...`
                            : task.description
                          : "-"}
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
                      <td className="d-none d-lg-table-cell">
                        <span className="th-category-pill">
                          {task.category}
                        </span>
                      </td>
                      <td className="d-none d-lg-table-cell">
                        {task.dueDate ? (
                          <span>
                            {formatLocalDate(
                              task.dueDate,
                              preferences.dateFormat,
                            )}
                            {task.dueTime ? ` ${task.dueTime}` : ""}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        <Button
                          variant="outline-secondary"
                          size="sm"
                          className="me-1"
                          onClick={() => handleOpenEdit(task)}
                          aria-label={`Editar ${task.title}`}
                        >
                          <FaEdit />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => setTaskToDelete(task)}
                          aria-label={`Excluir ${task.title}`}
                        >
                          <FaTrash />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <TaskModal
        show={modalOpen}
        onHide={() => setModalOpen(false)}
        onSave={handleSaveTask}
        editingTask={editingTask}
      />

      <Modal
        show={!!taskToDelete}
        onHide={() => setTaskToDelete(null)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Confirmar exclusão</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Tem certeza que deseja excluir a tarefa{" "}
          <strong>{taskToDelete?.title}</strong>? Essa ação não pode ser
          desfeita.
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => setTaskToDelete(null)}
          >
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleConfirmDelete}>
            Excluir tarefa
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default TasksPage;
