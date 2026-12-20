import {FiColumns,FiList,FiPlus,FiTag,FiSearch,FiSliders,FiEdit2,FiTrash2,FiCalendar} from "react-icons/fi";
import EmptyArt from "../../components/Brand/EmptyArt";
import React from "react";
import { useSearchParams } from "react-router-dom";
import type { Task, TaskPriority, TaskStatus } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { formatLocalDate, parseLocalDate } from "../../utils/date";
import { Modal } from "../../components/Native/Modal";
import { Button } from "../../components/Native/Button";
import PriorityChip from "../../components/CadernoVivo/PriorityChip";
import TaskModal from "../../components/Tasks/TaskModal";

type ViewMode = "list" | "kanban";

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  baixa: 1,
  media: 2,
  alta: 3,
  urgente: 4,
};

const KANBAN_COLUMNS: { status: TaskStatus; title: string; emptyHint: string }[] = [
  { status: "pendente", title: "Pendentes", emptyHint: "Nada na fila por enquanto." },
  { status: "em_andamento", title: "Em andamento", emptyHint: "Puxe uma tarefa para começar." },
  { status: "atrasada", title: "Atrasadas", emptyHint: "Nenhuma pendência atrasada." },
  { status: "concluida", title: "Concluídas", emptyHint: "Suas conquistas aparecem aqui." },
];

const DEFAULT_CATEGORIES = [
  "Trabalho",
  "Projetos",
  "Estudos",
  "Pessoal",
  "Saúde",
  "Finanças",
  "Outros",
];

const TasksPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    tasks,
    preferences,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
  } = useData();
  const { showToast } = useToast();

  const initialView: ViewMode = searchParams.get("view") === "kanban" ? "kanban" : "list";
  const initialStatus = (searchParams.get("status") as TaskStatus | null) || "todos";

  const [viewMode, setViewMode] = React.useState<ViewMode>(initialView);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState<TaskStatus | "todos">(initialStatus);
  const [filterPriority, setFilterPriority] = React.useState<TaskPriority | "todas">("todas");
  const [filterCategory, setFilterCategory] = React.useState<string>("todas");
  const [sortBy, setSortBy] = React.useState<"dueDate" | "priority" | "title">("dueDate");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = React.useState<Task | null>(null);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dropColumn, setDropColumn] = React.useState<TaskStatus | null>(null);
  const [categoriesModalOpen, setCategoriesModalOpen] = React.useState(false);

  React.useEffect(() => {
    const statusParam = searchParams.get("status") as TaskStatus | null;
    if (statusParam) setFilterStatus(statusParam);
    const viewParam = searchParams.get("view");
    if (viewParam === "kanban" || viewParam === "list") setViewMode(viewParam);
  }, [searchParams]);

  const categories = React.useMemo(
    () =>
      Array.from(
        new Set([...DEFAULT_CATEGORIES, ...tasks.map((t) => t.category).filter(Boolean)]),
      ).sort(),
    [tasks],
  );

  const filteredTasks = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tasks
      .filter((t) => {
        const matchQuery =
          !q ||
          t.title.toLowerCase().includes(q) ||
          (t.description?.toLowerCase().includes(q) ?? false) ||
          (t.category || "").toLowerCase().includes(q);
        const matchStatus = filterStatus === "todos" || t.status === filterStatus;
        const matchPriority = filterPriority === "todas" || t.priority === filterPriority;
        const matchCategory = filterCategory === "todas" || t.category === filterCategory;
        return matchQuery && matchStatus && matchPriority && matchCategory;
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        }
        if (sortBy === "title") {
          return a.title.localeCompare(b.title, "pt-BR");
        }
        const da = parseLocalDate(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const db = parseLocalDate(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return da - db;
      });
  }, [tasks, searchTerm, filterStatus, filterPriority, filterCategory, sortBy]);

  const pageSize=30;
  const [page,setPage]=React.useState(1);
  React.useEffect(()=>setPage(1),[searchTerm,filterStatus,filterPriority,filterCategory,sortBy,viewMode]);
  const pages=Math.max(1,Math.ceil(filteredTasks.length/pageSize));
  const currentPage=Math.min(page,pages);
  const pageTasks=filteredTasks.slice((currentPage-1)*pageSize,currentPage*pageSize);
  const listTitle=React.useRef<HTMLHeadingElement>(null);
  const showPage=(target:number)=>{
    setPage(target);
    listTitle.current?.focus({preventScroll:true});
    listTitle.current?.scrollIntoView({block:"start"});
  };

  const switchView = (mode: ViewMode) => {
    setViewMode(mode);
    const next = new URLSearchParams(searchParams);
    if (mode === "kanban") {
      next.set("view", "kanban");
    } else {
      next.delete("view");
    }
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterStatus("todos");
    setFilterPriority("todas");
    setFilterCategory("todas");
    const next = new URLSearchParams(searchParams);
    next.delete("status");
    setSearchParams(next);
  };

  const handleSaveTask = (
    taskData: Omit<Task, "id" | "createdAt">,
    editingId?: string,
  ) => {
    if (editingId) {
      updateTask(editingId, taskData);
      showToast("Alterações salvas.", "success");
    } else {
      addTask(taskData);
      showToast("Tarefa criada.", "success");
    }
  };

  const handleMoveStatus = (taskId: string, nextStatus: TaskStatus) => {
    updateTask(taskId, {
      status: nextStatus,
      completedAt: nextStatus === "concluida" ? new Date().toISOString() : undefined,
    });
    showToast("Status atualizado.", "info");
  };

  const handleConfirmDelete = () => {
    if (!taskToDelete) return;
    deleteTask(taskToDelete.id);
    showToast(`"${taskToDelete.title}" removida.`, "info");
    setTaskToDelete(null);
  };

  const [filtersOpen,setFiltersOpen]=React.useState(initialStatus!=="todos");
  const activeFilters = [filterStatus !== "todos",filterPriority !== "todas",filterCategory !== "todas"].filter(Boolean).length;
  const hasFilters =
    Boolean(searchTerm) ||
    filterStatus !== "todos" ||
    filterPriority !== "todas" ||
    filterCategory !== "todas";

  return (
    <section className="animate-fade-in-down" aria-labelledby="tasks-title">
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
          <h1 ref={listTitle} tabIndex={-1} id="tasks-title" className="page-title">
            Minhas tarefas
          </h1>
          <p className="page-subtitle mt-1">
            {filteredTasks.length} {filteredTasks.length === 1 ? "tarefa" : "tarefas"}{hasFilters ? " com os filtros atuais" : " no total"}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
          <div
            role="group"
            aria-label="Modo de visualização"
            style={{
              display: "inline-flex",
              background: "var(--cv-surface-soft)",
              padding: "4px",
              borderRadius: "var(--r-sm)",
              border: "1px solid var(--cv-border)",
            }}
          >
            {(["list", "kanban"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => switchView(mode)}
                className="th-btn"
                style={{
                  minHeight: "36px",
                  padding: "0 14px",
                  border: "none",
                  background: viewMode === mode ? "var(--cv-surface)" : "transparent",
                  color: viewMode === mode ? "var(--cv-ink)" : "var(--cv-ink-muted)",
                  boxShadow: viewMode === mode ? "var(--sh-sm)" : "none",
                }}
              >
                {mode === "list" ? <><FiList/> Lista</> : <><FiColumns/> Kanban</>}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="th-btn th-btn-outline"
            style={{ padding: "0 14px" }}
            onClick={() => setCategoriesModalOpen(true)}
          >
            <FiTag/> Categorias
          </button>

          <button
            type="button"
            className="th-btn th-btn-accent"
            style={{ padding: "0 18px" }}
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
          >
            <FiPlus size={18}/> Nova tarefa
          </button>
        </div>
      </header>

      {/* Busca e filtros */}
      <div className="task-tools">
        <div className="search-box">
          <FiSearch aria-hidden="true"/>
        <input
          type="search"
          aria-label="Buscar tarefas"
          placeholder="Buscar tarefas…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="th-input"

        />

        </div>
        <button className="th-btn th-btn-outline" type="button" aria-expanded={filtersOpen} aria-controls="task-filters" onClick={()=>setFiltersOpen(!filtersOpen)}>
          <FiSliders/> Filtros {activeFilters>0 && <span className="cv-chip cv-chip-primary">{activeFilters}</span>}
        </button>
        <div id="task-filters" hidden={!filtersOpen}>
        <select
          aria-label="Filtrar por status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as TaskStatus | "todos")}
          className="th-select"

        >
          <option value="todos">Todos os status</option>
          <option value="pendente">Pendentes</option>
          <option value="em_andamento">Em andamento</option>
          <option value="atrasada">Atrasadas</option>
          <option value="concluida">Concluídas</option>
          <option value="cancelada">Canceladas</option>
        </select>

        <select
          aria-label="Filtrar por prioridade"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as TaskPriority | "todas")}
          className="th-select"

        >
          <option value="todas">Todas as prioridades</option>
          <option value="urgente">Urgente</option>
          <option value="alta">Alta</option>
          <option value="media">Média</option>
          <option value="baixa">Baixa</option>
        </select>

        <select
          aria-label="Filtrar por categoria"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="th-select"

        >
          <option value="todas">Todas as categorias</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Ordenar tarefas"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "dueDate" | "priority" | "title")}
          className="th-select"

        >
          <option value="dueDate">Ordenar: Prazo</option>
          <option value="priority">Ordenar: Prioridade</option>
          <option value="title">Ordenar: Título</option>
        </select>

        </div>
        {hasFilters && (
          <button
            type="button"
            className="th-btn th-btn-ghost"
            style={{ padding: "0 12px", fontSize: "0.85rem" }}
            onClick={clearFilters}
          >
            Limpar
          </button>
        )}
      </div>

      {/* Lista ou Kanban */}
      {viewMode === "list" ? (
        filteredTasks.length === 0 ? (
          <div className="th-card studio-empty">
            <EmptyArt kind={tasks.length ? "search" : "tasks"}/>
            <h2 className="cv-display" style={{ margin: "0 0 8px", fontSize: "1.35rem" }}>
              {tasks.length === 0
                ? "Sua lista está vazia"
                : "Nenhuma tarefa encontrada"}
            </h2>
            <p className="text-muted mb-3">
              {tasks.length === 0
                ? "Crie uma tarefa para começar a organizar seu dia."
                : "Limpe os filtros ou ajuste a busca para ver suas outras tarefas."}
            </p>
            {tasks.length === 0 ? (
              <button
                type="button"
                className="th-btn th-btn-accent"
                style={{ padding: "0 18px" }}
                onClick={() => setModalOpen(true)}
              >
                Criar primeira tarefa
              </button>
            ) : (
              <button
                type="button"
                className="th-btn th-btn-outline"
                style={{ padding: "0 18px" }}
                onClick={clearFilters}
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <ul className="task-list th-card"
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: 0,
            }}
          >
            {pageTasks.map((task) => {
              const done = task.status === "concluida";
              return (
                <li
                  key={task.id}
                  className="th-card p-3"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      flex: "1 1 260px",
                      minWidth: 0,
                    }}
                  >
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
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.975rem",
                          textDecoration: done ? "line-through" : "none",
                        }}
                      >
                        {task.title}
                      </div>
                      <div
                        style={{
                          fontSize: "0.8125rem",
                          color: "var(--cv-ink-muted)",
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <span>{task.category || "Geral"}</span>
                        <span className="cv-tabular"><FiCalendar aria-hidden="true"/> {task.dueDate
                            ? formatLocalDate(task.dueDate, preferences.dateFormat)
                            : "Sem prazo"}
                          {task.dueTime ? ` às ${task.dueTime}` : ""}
                        </span>
                        {task.reminder && !done && task.status !== "cancelada" && (
                          <span>Lembrete em {new Date(task.reminder).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                        )}
                        {task.status === "atrasada" && (
                          <span style={{ color: "var(--cv-danger-ink)", fontWeight: 600 }}>
                            · Atrasada
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <PriorityChip priority={task.priority} />
                    <button
                      type="button"
                      className="th-btn th-btn-ghost"
                      style={{ minHeight: "36px", padding: "0 10px" }}
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                    >
                      <FiEdit2/> Editar
                    </button>
                    <button
                      type="button"
                      className="th-btn th-btn-ghost"
                      style={{
                        minHeight: "36px",
                        padding: "0 10px",
                        color: "var(--cv-danger-ink)",
                      }}
                      onClick={() => setTaskToDelete(task)}
                    >
                      <FiTrash2/> Excluir
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <div className="cv-kanban-board" role="region" aria-label="Quadro Kanban de tarefas">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status} data-status={col.status}
                className={`cv-kanban-col ${dropColumn === col.status ? "is-drop-target" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropColumn(col.status);
                }}
                onDragLeave={() => setDropColumn(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropColumn(null);
                  if (draggingId) {
                    handleMoveStatus(draggingId, col.status);
                    setDraggingId(null);
                  }
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                  }}
                >
                  <h2 className="cv-display" style={{ margin: 0, fontSize: "1.05rem" }}>
                    {col.title}
                  </h2>
                  <span className="cv-chip cv-chip-baixa cv-tabular">{colTasks.length}</span>
                </div>

                {colTasks.length === 0 ? (
                  <p
                    style={{
                      margin: "24px 8px",
                      textAlign: "center",
                      fontSize: "0.85rem",
                      color: "var(--cv-ink-muted)",
                    }}
                  >
                    {col.emptyHint}
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {colTasks.map((task) => (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggingId(task.id)}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDropColumn(null);
                        }}
                        className="th-card p-3"
                        style={{ cursor: "grab" }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: "8px",
                            marginBottom: "8px",
                          }}
                        >
                          <PriorityChip priority={task.priority} />
                          {task.dueDate && (
                            <span className="cv-tabular small text-muted">
                              {formatLocalDate(task.dueDate, preferences.dateFormat)}
                            </span>
                          )}
                        </div>
                        <h3 style={{ margin: "0 0 10px", fontSize: "0.9375rem", fontWeight: 600 }}>
                          {task.title}
                        </h3>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span className="small text-muted">{task.category || "Geral"}</span>
                          <select
                            aria-label={`Mover status de ${task.title}`}
                            value={task.status}
                            onChange={(e) =>
                              handleMoveStatus(task.id, e.target.value as TaskStatus)
                            }
                            style={{
                              fontSize: "0.75rem",
                              padding: "4px 8px",
                              borderRadius: "var(--r-xs)",
                              border: "1px solid var(--cv-border)",
                              background: "var(--cv-bg)",
                              color: "var(--cv-ink)",
                            }}
                          >
                            <option value="pendente">Pendente</option>
                            <option value="em_andamento">Em andamento</option>
                            <option value="atrasada">Atrasada</option>
                            <option value="concluida">Concluída</option>
                          </select>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode==="list" && pages>1 && (
        <nav className="task-pages" aria-label="Páginas de tarefas">
          <button type="button" className="th-btn th-btn-outline" disabled={currentPage===1} onClick={()=>showPage(currentPage-1)}>Anterior</button>
          <span aria-live="polite">{currentPage} de {pages}</span>
          <button type="button" className="th-btn th-btn-outline" disabled={currentPage===pages} onClick={()=>showPage(currentPage+1)}>Próxima</button>
        </nav>
      )}
      {/* Categorias */}
      <Modal
        isOpen={categoriesModalOpen}
        onClose={() => setCategoriesModalOpen(false)}
        title="Categorias"
        size="md"
      >
        <p className="text-muted small mb-3">
          Toque em uma categoria para filtrar suas tarefas rapidamente.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
          <button
            type="button"
            className={`cv-chip ${filterCategory === "todas" ? "cv-chip-primary" : "cv-chip-baixa"}`}
            style={{ cursor: "pointer", padding: "8px 14px" }}
            onClick={() => {
              setFilterCategory("todas");
              setCategoriesModalOpen(false);
            }}
          >
            Todas ({tasks.length})
          </button>
          {categories.map((cat) => {
            const count = tasks.filter((t) => t.category === cat).length;
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                className={`cv-chip ${active ? "cv-chip-primary" : "cv-chip-baixa"}`}
                style={{ cursor: "pointer", padding: "8px 14px" }}
                onClick={() => {
                  setFilterCategory(cat);
                  setCategoriesModalOpen(false);
                }}
              >
                {cat} · <span className="cv-tabular">{count}</span>
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button variant="ghost" size="sm" onClick={() => setCategoriesModalOpen(false)}>
            Fechar
          </Button>
        </div>
      </Modal>

      <TaskModal
        show={modalOpen}
        onHide={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        editingTask={editingTask}
      />

      <Modal
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        title="Excluir tarefa"
        size="sm"
      >
        <p className="mb-4">
          Deseja remover <strong>"{taskToDelete?.title}"</strong>? Essa ação não pode ser desfeita.
        </p>
        <div className="d-flex justify-content-end gap-2">
          <Button variant="ghost" size="md" onClick={() => setTaskToDelete(null)}>
            Cancelar
          </Button>
          <Button variant="danger" size="md" onClick={handleConfirmDelete}>
            Excluir
          </Button>
        </div>
      </Modal>
    </section>
  );
};

export default TasksPage;
