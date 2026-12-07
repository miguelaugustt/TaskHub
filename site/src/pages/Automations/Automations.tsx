import React from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Dropdown,
  Form,
  Modal,
  Row,
  Table,
} from "react-bootstrap";
import {
  FaClock,
  FaPlay,
  FaPlus,
  FaShieldAlt,
  FaStop,
  FaTerminal,
} from "react-icons/fa";
import type { Automation, AutomationPermission } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { formatRelativeTime } from "../../utils/date";
import {
  sanitizeMultilineText,
  sanitizeText,
  validateAutomationPath,
} from "../../utils/security";

const STATUS_META: Record<Automation["status"], { bg: string; label: string }> =
  {
    active: { bg: "success", label: "Ativa" },
    disabled: { bg: "secondary", label: "Desativada" },
    error: { bg: "danger", label: "Erro" },
    scheduled: { bg: "info", label: "Agendada" },
  };

const PERMISSION_OPTIONS: { key: AutomationPermission; label: string }[] = [
  { key: "read", label: "Leitura (read)" },
  { key: "write", label: "Escrita (write)" },
  { key: "execute", label: "Execução (execute)" },
];

const AutomationsPage: React.FC = () => {
  const {
    automations,
    addAutomation,
    updateAutomation,
    deleteAutomation,
    toggleAutomation,
    executeAutomation,
  } = useData();
  const { showToast } = useToast();

  const [formModalOpen, setFormModalOpen] = React.useState(false);
  const [editingAutomation, setEditingAutomation] =
    React.useState<Automation | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [filePath, setFilePath] = React.useState("");
  const [scheduleTime, setScheduleTime] = React.useState("");
  const [enabled, setEnabled] = React.useState(true);
  const [permissions, setPermissions] = React.useState<AutomationPermission[]>([
    "execute",
  ]);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [confirmExecuteTarget, setConfirmExecuteTarget] =
    React.useState<Automation | null>(null);
  const [executing, setExecuting] = React.useState(false);
  const [executionOutput, setExecutionOutput] = React.useState<{
    name: string;
    output: string;
    ok: boolean;
    simulated: boolean;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Automation | null>(
    null,
  );

  const openCreateModal = () => {
    setEditingAutomation(null);
    setName("");
    setDescription("");
    setFilePath("");
    setScheduleTime("");
    setEnabled(true);
    setPermissions(["execute"]);
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = (automation: Automation) => {
    setEditingAutomation(automation);
    setName(automation.name);
    setDescription(automation.description || "");
    setFilePath(automation.filePath);
    setScheduleTime(automation.schedule?.dateTime || "");
    setEnabled(automation.enabled);
    setPermissions(automation.permissions);
    setFormError(null);
    setFormModalOpen(true);
  };

  const togglePermission = (perm: AutomationPermission) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleSaveAutomation = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = sanitizeText(name, 80);
    if (cleanName.length < 2) {
      setFormError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }

    const pathCheck = validateAutomationPath(filePath);
    if (!pathCheck.valid) {
      setFormError(pathCheck.error || "Caminho inválido.");
      return;
    }

    if (permissions.length === 0) {
      setFormError("Selecione ao menos uma permissão.");
      return;
    }

    const payload = {
      name: cleanName,
      description: sanitizeMultilineText(description, 400) || undefined,
      filePath: sanitizeText(filePath, 260),
      enabled,
      permissions,
      schedule: scheduleTime
        ? { type: "daily" as const, dateTime: scheduleTime }
        : undefined,
    };

    try {
      if (editingAutomation) {
        updateAutomation(editingAutomation.id, payload);
        showToast("Automação atualizada.", "success");
      } else {
        addAutomation(payload);
        showToast("Automação cadastrada com sucesso!", "success");
      }
      setFormModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Erro ao salvar automação.",
      );
    }
  };

  const handleRunConfirmed = async () => {
    if (!confirmExecuteTarget) return;
    const target = confirmExecuteTarget;
    setExecuting(true);
    try {
      const result = await executeAutomation(target.id);
      setExecutionOutput({
        name: target.name,
        output: result.output,
        ok: result.ok,
        simulated: result.simulated,
      });
      if (result.ok) {
        showToast(
          result.simulated
            ? `"${target.name}": execução simulada no navegador.`
            : `Automação "${target.name}" executada.`,
          "success",
        );
      } else {
        showToast(`Automação "${target.name}" falhou.`, "danger");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Falha na execução.",
        "danger",
      );
    } finally {
      setExecuting(false);
      setConfirmExecuteTarget(null);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteAutomation(deleteTarget.id);
    showToast(`Automação "${deleteTarget.name}" removida.`, "info");
    setDeleteTarget(null);
  };

  const getNextRunLabel = (automation: Automation) => {
    if (!automation.enabled) return "Desativada";
    if (automation.schedule?.dateTime)
      return `Diário às ${automation.schedule.dateTime}`;
    if (!automation.nextRun) return "Manual";
    const diffMs = new Date(automation.nextRun).getTime() - Date.now();
    if (diffMs <= 0) return "Em breve";
    const mins = Math.floor(diffMs / 60_000);
    const hours = Math.floor(mins / 60);
    if (hours > 24) return `${Math.floor(hours / 24)} dia(s)`;
    if (hours > 0) return `${hours}h ${mins % 60}m`;
    return `${mins}m`;
  };

  return (
    <div className="animate-fade-in-down">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="page-title mb-1">Automações</h1>
          <p className="page-subtitle mb-0">
            Gerencie scripts locais validados (.bat, .cmd, .ps1). No app
            Windows, o script roda neste computador enquanto o TaskHub estiver
            aberto.
          </p>
        </div>
        <Button variant="primary" onClick={openCreateModal}>
          <FaPlus className="me-1" />
          Nova automação
        </Button>
      </div>

      {/* Estatísticas */}
      <Row className="g-3 mb-4">
        <Col xs={12} md={4}>
          <div className="stat-card">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">Ativas</div>
                <div className="stat-card-value text-success">
                  {automations.filter((a) => a.enabled).length}
                </div>
              </div>
              <div className="stat-card-icon success">
                <FaPlay />
              </div>
            </div>
          </div>
        </Col>
        <Col xs={12} md={4}>
          <div className="stat-card">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">Agendadas</div>
                <div className="stat-card-value text-warning">
                  {automations.filter((a) => a.status === "scheduled").length}
                </div>
              </div>
              <div className="stat-card-icon warning">
                <FaClock />
              </div>
            </div>
          </div>
        </Col>
        <Col xs={12} md={4}>
          <div className="stat-card">
            <div className="stat-card-header">
              <div>
                <div className="stat-card-title">Desativadas</div>
                <div className="stat-card-value text-secondary">
                  {automations.filter((a) => !a.enabled).length}
                </div>
              </div>
              <div className="stat-card-icon danger">
                <FaStop />
              </div>
            </div>
          </div>
        </Col>
      </Row>

      {/* Tabela */}
      <Card>
        <Card.Header>
          <strong>{automations.length}</strong> automação(ões) cadastrada(s)
        </Card.Header>
        <Card.Body className="p-0">
          {automations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🤖</div>
              <h5 className="empty-state-title">
                Nenhuma automação cadastrada
              </h5>
              <p className="empty-state-text mb-3">
                Cadastre seu primeiro script para automatizar rotinas neste
                computador.
              </p>
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <FaPlus className="me-1" /> Nova automação
              </Button>
            </div>
          ) : (
            <Table responsive hover className="mb-0 align-middle">
              <thead>
                <tr>
                  <th>Automação</th>
                  <th>Script</th>
                  <th>Status</th>
                  <th className="d-none d-lg-table-cell">Última execução</th>
                  <th className="d-none d-lg-table-cell">Agenda</th>
                  <th className="text-end">Ações</th>
                </tr>
              </thead>
              <tbody>
                {automations.map((automation) => (
                  <tr key={automation.id}>
                    <td>
                      <div className="fw-semibold">{automation.name}</div>
                      {automation.description && (
                        <small className="text-muted">
                          {automation.description}
                        </small>
                      )}
                    </td>
                    <td>
                      <code
                        className="th-code-chip"
                        title={automation.filePath}
                      >
                        {automation.filePath.split(/[/\\]/).pop()}
                      </code>
                    </td>
                    <td>
                      <Badge bg={STATUS_META[automation.status].bg}>
                        {STATUS_META[automation.status].label}
                      </Badge>
                    </td>
                    <td className="d-none d-lg-table-cell text-muted">
                      {formatRelativeTime(automation.lastRun)}
                    </td>
                    <td className="d-none d-lg-table-cell text-muted">
                      {getNextRunLabel(automation)}
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex align-items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline-primary"
                          disabled={!automation.enabled}
                          onClick={() => setConfirmExecuteTarget(automation)}
                          title="Executar agora"
                          aria-label={`Executar ${automation.name}`}
                        >
                          <FaPlay size={11} />
                        </Button>
                        <Dropdown align="end">
                          <Dropdown.Toggle
                            variant="outline-secondary"
                            size="sm"
                            aria-label={`Mais ações para ${automation.name}`}
                          >
                            ⋮
                          </Dropdown.Toggle>
                          <Dropdown.Menu>
                            <Dropdown.Item
                              onClick={() => toggleAutomation(automation.id)}
                            >
                              {automation.enabled ? "Desativar" : "Ativar"}
                            </Dropdown.Item>
                            <Dropdown.Item
                              onClick={() => openEditModal(automation)}
                            >
                              Editar
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item
                              className="text-danger"
                              onClick={() => setDeleteTarget(automation)}
                            >
                              Excluir
                            </Dropdown.Item>
                          </Dropdown.Menu>
                        </Dropdown>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Modal Criar / Editar */}
      <Modal
        show={formModalOpen}
        onHide={() => setFormModalOpen(false)}
        centered
      >
        <Form onSubmit={handleSaveAutomation}>
          <Modal.Header closeButton>
            <Modal.Title>
              {editingAutomation ? "Editar Automação" : "Nova Automação"}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}

            <Form.Group className="mb-3" controlId="autoName">
              <Form.Label>Nome *</Form.Label>
              <Form.Control
                type="text"
                placeholder="Ex.: Backup Diário"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="autoPath">
              <Form.Label>Caminho do script *</Form.Label>
              <Form.Control
                type="text"
                placeholder="C:\Scripts\backup.bat"
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                maxLength={260}
                required
              />
              <Form.Text className="text-muted">
                No app Windows: .bat, .cmd e .ps1. Sem caminhos de rede (UNC)
                nem travessia de diretório.
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-3" controlId="autoDesc">
              <Form.Label>Descrição</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={400}
              />
            </Form.Group>

            <Row className="g-3 mb-3 align-items-center">
              <Col sm={6}>
                <Form.Group controlId="autoSchedule">
                  <Form.Label>Horário diário (opcional)</Form.Label>
                  <Form.Control
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col sm={6} className="pt-sm-4">
                <Form.Check
                  type="switch"
                  id="autoEnabled"
                  label="Automação ativa"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
              </Col>
            </Row>

            <Form.Group>
              <Form.Label>Permissões da automação</Form.Label>
              <div className="d-flex flex-wrap gap-3">
                {PERMISSION_OPTIONS.map((opt) => (
                  <Form.Check
                    key={opt.key}
                    type="checkbox"
                    id={`perm-${opt.key}`}
                    label={opt.label}
                    checked={permissions.includes(opt.key)}
                    onChange={() => togglePermission(opt.key)}
                  />
                ))}
              </div>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline-secondary"
              onClick={() => setFormModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              {editingAutomation ? "Salvar alterações" : "Cadastrar"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Confirmação de execução */}
      <Modal
        show={!!confirmExecuteTarget}
        onHide={() => setConfirmExecuteTarget(null)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2">
            <FaShieldAlt className="text-warning" />
            Confirmar execução
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-2">
            Deseja executar a automação{" "}
            <strong>{confirmExecuteTarget?.name}</strong>?
          </p>
          <p className="text-muted small mb-2">
            A execução acontece neste computador, somente enquanto o TaskHub
            estiver aberto. No navegador, a execução é simulada.
          </p>
          <div className="p-2 rounded border small">
            <div>
              <strong>Script:</strong>{" "}
              <code>{confirmExecuteTarget?.filePath}</code>
            </div>
            <div>
              <strong>Permissões:</strong>{" "}
              {confirmExecuteTarget?.permissions.join(", ")}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => setConfirmExecuteTarget(null)}
            disabled={executing}
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleRunConfirmed()}
            disabled={executing}
          >
            {executing ? "Executando..." : "Executar agora"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Console de saída */}
      <Modal
        show={!!executionOutput}
        onHide={() => setExecutionOutput(null)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2">
            <FaTerminal className="text-primary" />
            Saída: {executionOutput?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {executionOutput?.simulated && (
            <Alert variant="warning" className="py-2 small">
              Execução simulada: para rodar o script de verdade, use o aplicativo
              Windows com o TaskHub aberto.
            </Alert>
          )}
          {executionOutput && !executionOutput.ok && (
            <Alert variant="danger" className="py-2 small">
              O script terminou com erro. Veja os detalhes abaixo.
            </Alert>
          )}
          <pre className="th-terminal-output mb-0">
            {executionOutput?.output}
          </pre>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={() => setExecutionOutput(null)}>
            Fechar
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Confirmação de exclusão */}
      <Modal
        show={!!deleteTarget}
        onHide={() => setDeleteTarget(null)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Excluir automação</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Tem certeza que deseja excluir <strong>{deleteTarget?.name}</strong>?
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => setDeleteTarget(null)}
          >
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleConfirmDelete}>
            Excluir
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AutomationsPage;
