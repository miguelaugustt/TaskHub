import React from "react";
import type { Automation, AutomationPermission } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { formatRelativeTime } from "../../utils/date";
import {
  sanitizeMultilineText,
  sanitizeText,
  validateAutomationPath,
} from "../../utils/security";
import { Button } from "../../components/Native/Button";
import { Input } from "../../components/Native/Input";
import { Modal } from "../../components/Native/Modal";
import { Switch } from "../../components/Native/Switch";
import { Textarea } from "../../components/Native/Textarea";

const STATUS_META: Record<Automation["status"], { label: string; className: string }> = {
  active: { label: "Ativa", className: "cv-chip cv-chip-success" },
  disabled: { label: "Pausada", className: "cv-chip cv-chip-baixa" },
  error: { label: "Precisa atenção", className: "cv-chip cv-chip-urgente" },
  scheduled: { label: "Agendada", className: "cv-chip cv-chip-media" },
};

const PERMISSION_OPTIONS: { key: AutomationPermission; label: string; badge: string }[] = [
  { key: "read", label: "Leitura (read)", badge: "Leitura" },
  { key: "write", label: "Escrita (write)", badge: "Escrita" },
  { key: "execute", label: "Execução (execute)", badge: "Execução" },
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
  const [editingAutomation, setEditingAutomation] = React.useState<Automation | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [filePath, setFilePath] = React.useState("");
  const [scheduleTime, setScheduleTime] = React.useState("");
  const [enabled, setEnabled] = React.useState(true);
  const [permissions, setPermissions] = React.useState<AutomationPermission[]>(["execute"]);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [confirmExecuteTarget, setConfirmExecuteTarget] = React.useState<Automation | null>(null);
  const [executing, setExecuting] = React.useState(false);
  const [executionOutput, setExecutionOutput] = React.useState<{
    name: string;
    output: string;
    ok: boolean;
    simulated: boolean;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Automation | null>(null);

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
      setFormError("Dê um nome com pelo menos 2 caracteres.");
      return;
    }

    const pathCheck = validateAutomationPath(filePath);
    if (!pathCheck.valid) {
      setFormError(pathCheck.error || "Caminho inválido.");
      return;
    }

    if (permissions.length === 0) {
      setFormError("Escolha pelo menos uma permissão para saber o que este script pode fazer.");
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
        showToast("Automação cadastrada com segurança.", "success");
      }
      setFormModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Não foi possível salvar esta automação.",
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
            : `Automação "${target.name}" concluída.`,
          "success",
        );
      } else {
        showToast(`"${target.name}" terminou com erro.`, "danger");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Falha na execução.", "danger");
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

  const getScheduleLabel = (automation: Automation) => {
    if (!automation.enabled) return "Pausada";
    if (automation.schedule?.dateTime) return `Todos os dias às ${automation.schedule.dateTime}`;
    return "Execução manual";
  };

  return (
    <section className="animate-fade-in-down" aria-labelledby="auto-title">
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
        <div style={{ maxWidth: "68ch" }}>
          <h1 id="auto-title" className="page-title">
            Automações
          </h1>
          <p className="page-subtitle mt-1">
            Scripts locais validados (.bat, .cmd, .ps1) com permissões explícitas. No aplicativo Windows, rodam no computador enquanto o TaskHub estiver aberto.
          </p>
        </div>

        <button
          type="button"
          className="th-btn th-btn-accent"
          style={{ padding: "0 18px" }}
          onClick={openCreateModal}
        >
          + Nova automação
        </button>
      </header>

      {/* Resumo */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "12px",
          marginBottom: "22px",
        }}
      >
        {[
          { label: "Ativas", value: automations.filter((a) => a.enabled).length },
          { label: "Agendadas", value: automations.filter((a) => a.status === "scheduled").length },
          { label: "Pausadas", value: automations.filter((a) => !a.enabled).length },
        ].map((stat) => (
          <div key={stat.label} className="th-card p-3">
            <div className="cv-stat-label">{stat.label}</div>
            <div className="cv-display cv-tabular" style={{ fontSize: "1.65rem", fontWeight: 700 }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {automations.length === 0 ? (
        <div className="th-card p-5 text-center">
          <h2 className="cv-display" style={{ margin: "0 0 8px", fontSize: "1.35rem" }}>
            Nenhuma rotina automatizada ainda
          </h2>
          <p className="text-muted mb-3" style={{ maxWidth: "52ch", margin: "0 auto" }}>
            Cadastre scripts locais do seu computador para backups ou tarefas repetitivas — você sempre escolhe as permissões e confirma antes de rodar.
          </p>
          <button
            type="button"
            className="th-btn th-btn-accent"
            style={{ padding: "0 18px" }}
            onClick={openCreateModal}
          >
            Cadastrar primeira automação
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: "16px",
          }}
        >
          {automations.map((automation) => {
            const meta = STATUS_META[automation.status];
            return (
              <article
                key={automation.id}
                className="th-card p-4"
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                  <div>
                    <h2 className="cv-display" style={{ margin: "0 0 4px", fontSize: "1.18rem" }}>
                      {automation.name}
                    </h2>
                    <span className={meta.className}>{meta.label}</span>
                  </div>
                  <Switch
                    checked={automation.enabled}
                    onChange={() => toggleAutomation(automation.id)}
                    aria-label={automation.enabled ? `Pausar ${automation.name}` : `Ativar ${automation.name}`}
                  />
                </div>

                {automation.description && (
                  <p className="mb-0" style={{ fontSize: "0.9rem", color: "var(--cv-ink-muted)" }}>
                    {automation.description}
                  </p>
                )}

                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: "var(--r-sm)",
                    background: "var(--cv-surface-soft)",
                    fontSize: "0.82rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <div>
                    <strong>Quando:</strong>{" "}
                    <span className="cv-tabular">{getScheduleLabel(automation)}</span>
                  </div>
                  <div style={{ wordBreak: "break-all" }}>
                    <strong>Script:</strong>{" "}
                    <code className="cv-mono">{automation.filePath}</code>
                  </div>
                  <div className="cv-tabular text-muted">
                    Última execução: {formatRelativeTime(automation.lastRun)}
                  </div>
                </div>

                {/* Selos de segurança */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                  <span className="small text-muted fw-semibold">Permissões:</span>
                  {automation.permissions.map((perm) => {
                    const label =
                      PERMISSION_OPTIONS.find((p) => p.key === perm)?.badge || perm;
                    return (
                      <span
                        key={perm}
                        className={`cv-chip ${perm === "execute" ? "cv-chip-alta" : "cv-chip-primary"}`}
                      >
                        🔒 {label}
                      </span>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "auto",
                    paddingTop: "8px",
                    borderTop: "1px solid var(--cv-border)",
                  }}
                >
                  <button
                    type="button"
                    className="th-btn th-btn-primary"
                    style={{ minHeight: "38px", padding: "0 14px", fontSize: "0.85rem" }}
                    onClick={() => setConfirmExecuteTarget(automation)}
                  >
                    Executar
                  </button>
                  <button
                    type="button"
                    className="th-btn th-btn-ghost"
                    style={{ minHeight: "38px", padding: "0 12px", fontSize: "0.85rem" }}
                    onClick={() => openEditModal(automation)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="th-btn th-btn-ghost"
                    style={{
                      minHeight: "38px",
                      padding: "0 12px",
                      fontSize: "0.85rem",
                      color: "var(--cv-danger-ink)",
                      marginLeft: "auto",
                    }}
                    onClick={() => setDeleteTarget(automation)}
                  >
                    Excluir
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingAutomation ? "Editar Automação" : "Nova Automação"}
        size="lg"
      >
        <form onSubmit={handleSaveAutomation}>
          {formError && (
            <div
              role="alert"
              className="mb-3 p-2"
              style={{
                background: "var(--cv-danger-soft)",
                border: "1px solid var(--cv-danger)",
                borderRadius: "var(--r-sm)",
                color: "var(--cv-danger-ink)",
              }}
            >
              {formError}
            </div>
          )}

          <div className="mb-3">
            <label className="d-block fw-semibold small mb-1">Nome da rotina *</label>
            <Input
              placeholder="Ex.: Backup diário de documentos"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              fullWidth
            />
          </div>

          <div className="mb-3">
            <label className="d-block fw-semibold small mb-1">Caminho do script *</label>
            <Input
              placeholder="C:\Scripts\backup.bat"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              maxLength={260}
              required
              fullWidth
            />
            <p className="text-muted small mt-1 mb-0">
              Aceita apenas arquivos locais .bat, .cmd ou .ps1 (sem caminhos de rede).
            </p>
          </div>

          <div className="mb-3">
            <label className="d-block fw-semibold small mb-1">O que ela faz?</label>
            <Textarea
              placeholder="Descreva rapidamente para lembrar depois..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
              fullWidth
            />
          </div>

          <div className="mb-3 d-flex flex-column gap-2">
            <div className="d-flex justify-content-between align-items-center">
              <span className="fw-semibold small">Horário diário (opcional)</span>
              <label className="d-flex align-items-center gap-2 cursor-pointer mb-0 small">
                <Switch checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                Ativa
              </label>
            </div>
            <Input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              fullWidth
            />
          </div>

          <div className="mb-4">
            <span className="d-block fw-semibold small mb-2">Selos de permissão</span>
            <div className="d-flex flex-wrap gap-3">
              {PERMISSION_OPTIONS.map((opt) => (
                <label key={opt.key} className="d-flex align-items-center gap-2 cursor-pointer small">
                  <input
                    type="checkbox"
                    checked={permissions.includes(opt.key)}
                    onChange={() => togglePermission(opt.key)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <Button type="button" variant="ghost" size="md" onClick={() => setFormModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="md">
              {editingAutomation ? "Salvar alterações" : "Cadastrar"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Execute confirmation */}
      <Modal
        isOpen={!!confirmExecuteTarget}
        onClose={() => setConfirmExecuteTarget(null)}
        title="Confirmar execução"
        size="md"
      >
        <div className="d-flex flex-column gap-3">
          <p className="mb-0">
            Executar <strong>{confirmExecuteTarget?.name}</strong> agora? No aplicativo Windows, o script roda neste computador com as permissões abaixo:
          </p>
          <div
            className="p-3"
            style={{
              background: "var(--cv-surface-soft)",
              borderRadius: "var(--r-md)",
              border: "1px solid var(--cv-border)",
            }}
          >
            <div className="mb-1">
              <strong>Arquivo:</strong>{" "}
              <code className="cv-mono">{confirmExecuteTarget?.filePath.split(/[/\\]/).pop()}</code>
            </div>
            <div>
              <strong>Permissões:</strong> {confirmExecuteTarget?.permissions.join(", ")}
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button
              variant="ghost"
              size="md"
              onClick={() => setConfirmExecuteTarget(null)}
              disabled={executing}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => void handleRunConfirmed()}
              disabled={executing}
            >
              {executing ? "Executando..." : "Executar agora"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Output modal */}
      <Modal
        isOpen={!!executionOutput}
        onClose={() => setExecutionOutput(null)}
        title={`Resultado: ${executionOutput?.name}`}
        size="lg"
      >
        <div className="d-flex flex-column gap-3">
          {executionOutput?.simulated && (
            <div
              className="p-2 small"
              style={{
                background: "var(--cv-warning-soft)",
                borderRadius: "var(--r-sm)",
                color: "var(--cv-warning-ink)",
              }}
            >
              Execução simulada no navegador. Para rodar o arquivo real, abra no aplicativo Windows.
            </div>
          )}
          {executionOutput && !executionOutput.ok && (
            <div
              className="p-2 small"
              style={{
                background: "var(--cv-danger-soft)",
                borderRadius: "var(--r-sm)",
                color: "var(--cv-danger-ink)",
              }}
            >
              O script retornou um erro. Confira a saída abaixo.
            </div>
          )}
          <pre className="th-terminal-output mb-0" style={{ maxHeight: "300px" }}>
            {executionOutput?.output}
          </pre>
          <div className="d-flex justify-content-end">
            <Button variant="primary" size="sm" onClick={() => setExecutionOutput(null)}>
              Fechar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Excluir automação"
        size="sm"
      >
        <p className="mb-4">
          Deseja remover <strong>{deleteTarget?.name}</strong>? O arquivo no seu computador não será apagado.
        </p>
        <div className="d-flex justify-content-end gap-2">
          <Button variant="ghost" size="md" onClick={() => setDeleteTarget(null)}>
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

export default AutomationsPage;
