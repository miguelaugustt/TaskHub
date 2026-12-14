import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { formatLocalDate, formatRelativeTime } from "../../utils/date";
import type { UserPreferences } from "../../types";
import { Button } from "../../components/Native/Button";
import { Input } from "../../components/Native/Input";
import { Select } from "../../components/Native/Select";
import { Switch } from "../../components/Native/Switch";
import { Modal } from "../../components/Native/Modal";
import ActivityDrawer from "../../components/CadernoVivo/ActivityDrawer";
import {
  isAndroidNative,
  notifyNative,
  requestNotificationPermission,
} from "../../services/nativeMobile";

const SETTINGS_TABS = [
  { id: "general" as const, name: "Geral" },
  { id: "appearance" as const, name: "Aparência" },
  { id: "security" as const, name: "Segurança" },
  { id: "sync" as const, name: "Sincronização" },
  { id: "account" as const, name: "Conta" },
];

const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isCloudMode, updateProfile, changePassword, deleteAccount } = useAuth();
  const { preferences, syncHistory, updatePreferences, triggerSync, exportUserData } = useData();
  const { isDark, setTheme } = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = React.useState<
    "general" | "appearance" | "security" | "sync" | "account"
  >("general");

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [isChangingPassword, setIsChangingPassword] = React.useState(false);

  const [profileName, setProfileName] = React.useState(user?.name || "");
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = React.useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = React.useState(false);
  const [isSendingNotificationTest, setIsSendingNotificationTest] = React.useState(false);

  React.useEffect(() => {
    setProfileName(user?.name || "");
  }, [user?.name]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      showToast("Senha atualizada com segurança.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erro ao atualizar senha.", "danger");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      updateProfile(profileName);
      showToast("Nome atualizado no seu caderno.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erro ao salvar perfil.", "warning");
    }
  };

  const handleSyncNow = async () => {
    const log = await triggerSync();
    showToast(log.summary, log.status === "success" ? "success" : "warning", "Sincronização");
  };

  const handleTestNotification = async () => {
    setIsSendingNotificationTest(true);
    try {
      const granted = await requestNotificationPermission();
      if (!granted) {
        showToast(
          "Permita notificações do TaskHub nas configurações do Android e tente novamente.",
          "warning",
        );
        return;
      }
      const delivered = await notifyNative(
        "TaskHub está pronto",
        "As notificações de tarefas estão funcionando neste celular.",
      );
      showToast(
        delivered
          ? "Notificação de teste enviada."
          : "Não foi possível enviar. Confira as notificações do TaskHub no Android.",
        delivered ? "success" : "warning",
      );
    } finally {
      setIsSendingNotificationTest(false);
    }
  };

  const handleExport = () => {
    const json = exportUserData();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `taskhub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Backup JSON exportado.", "success");
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      await deleteAccount();
      setDeleteModalOpen(false);
      showToast("Conta e dados removidos.", "info");
      navigate("/login", { replace: true });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Não foi possível excluir a conta.",
        "danger",
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <section className="animate-fade-in-down" aria-labelledby="settings-title">
      <header className="mb-4">
        <h1 id="settings-title" className="page-title">
          Configurações
        </h1>
        <p className="page-subtitle mt-1">
          Ajuste idioma, aparência, segurança e sincronização do seu jeito
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
          alignItems: "start",
        }}
      >
        {/* Navegação das abas */}
        <nav
          aria-label="Seções de configuração"
          className="th-card p-2"
          style={{ maxWidth: "280px", display: "flex", flexDirection: "column", gap: "4px" }}
        >
          {SETTINGS_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`cv-nav-link ${active ? "active" : ""}`}
                style={{ border: "none", background: active ? undefined : "transparent", width: "100%", textAlign: "left", cursor: "pointer" }}
              >
                {tab.name}
              </button>
            );
          })}
        </nav>

        {/* Painel de conteúdo */}
        <div className="th-card p-4" style={{ gridColumn: "span 2", maxWidth: "68ch" }}>
          {activeTab === "general" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="cv-display mb-0" style={{ fontSize: "1.3rem" }}>
                Configurações Gerais
              </h2>

              <div>
                <label className="d-block fw-semibold small mb-1">Idioma</label>
                <Select
                  options={[
                    { value: "pt-BR", label: "Português (Brasil)" },
                    { value: "en-US", label: "English (US)" },
                    { value: "es-ES", label: "Español" },
                  ]}
                  value={preferences.language}
                  onChange={(e) => {
                    updatePreferences({
                      language: e.target.value as UserPreferences["language"],
                    });
                    showToast("Preferência de idioma salva.", "success");
                  }}
                  fullWidth
                />
              </div>

              <div>
                <label className="d-block fw-semibold small mb-1">Fuso horário</label>
                <Select
                  options={[
                    { value: "America/Sao_Paulo", label: "America/Sao_Paulo (GMT-3)" },
                    { value: "UTC", label: "UTC" },
                    { value: "Europe/London", label: "Europe/London" },
                  ]}
                  value={preferences.timezone}
                  onChange={(e) => {
                    updatePreferences({ timezone: e.target.value });
                    showToast("Fuso horário atualizado.", "success");
                  }}
                  fullWidth
                />
              </div>

              <div>
                <label className="d-block fw-semibold small mb-1">Formato de data</label>
                <Select
                  options={[
                    { value: "dd/MM/yyyy", label: "dd/MM/yyyy" },
                    { value: "MM/dd/yyyy", label: "MM/dd/yyyy" },
                    { value: "yyyy-MM-dd", label: "yyyy-MM-dd" },
                  ]}
                  value={preferences.dateFormat}
                  onChange={(e) => {
                    updatePreferences({
                      dateFormat: e.target.value as UserPreferences["dateFormat"],
                    });
                    showToast("Formato de data salvo.", "success");
                  }}
                  fullWidth
                />
              </div>

              <div>
                <label className="d-block fw-semibold small mb-1">Formato de hora</label>
                <Select
                  options={[
                    { value: "24h", label: "24 horas" },
                    { value: "12h", label: "12 horas (AM/PM)" },
                  ]}
                  value={preferences.timeFormat}
                  onChange={(e) => {
                    updatePreferences({
                      timeFormat: e.target.value as UserPreferences["timeFormat"],
                    });
                    showToast("Formato de hora salvo.", "success");
                  }}
                  fullWidth
                />
              </div>

              <label className="d-flex align-items-center gap-2 cursor-pointer mb-0 small">
                <Switch
                  checked={preferences.notifications}
                  onChange={async (e) => {
                    const enabled = e.target.checked;
                    updatePreferences({ notifications: enabled });
                    if (enabled && isAndroidNative()) {
                      const granted = await requestNotificationPermission();
                      showToast(
                        granted
                          ? "Notificações permitidas neste celular."
                          : "Permita notificações do TaskHub nas configurações do Android.",
                        granted ? "success" : "warning",
                      );
                    }
                  }}
                />
                Exibir notificações de tarefas e automações
              </label>
              {isAndroidNative() && (
                <div className="d-flex flex-column align-items-start gap-2">
                  <p className="text-muted small mb-0">
                    O Android precisa autorizar os avisos do TaskHub. Envie um teste para confirmar que eles aparecem na barra de notificações.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void handleTestNotification()}
                    disabled={isSendingNotificationTest}
                  >
                    {isSendingNotificationTest ? "Enviando…" : "Enviar notificação de teste"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {activeTab === "appearance" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="cv-display mb-0" style={{ fontSize: "1.3rem" }}>
                Aparência
              </h2>
              <p className="text-muted small mb-0">
                Escolha o ambiente que deixa sua leitura mais descansada. A troca é salva automaticamente.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px" }}>
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className="th-card p-3"
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    background: "#F1F4EF",
                    color: "#142629",
                    borderColor: !isDark ? "var(--cv-primary)" : "#D7E0DC",
                    borderWidth: !isDark ? "2px" : "1px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                    <span className="fw-bold">☀️ Claro · Papel & Linho</span>
                    {!isDark && <span className="cv-chip cv-chip-primary">Ativo</span>}
                  </div>
                  <div style={{ height: "42px", borderRadius: "10px", background: "#FBFCF9", border: "1px solid #D7E0DC", padding: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ width: "14px", height: "14px", borderRadius: "50%", background: "#1C5050" }} />
                    <span style={{ width: "60%", height: "8px", borderRadius: "99px", background: "#E8EDE7" }} />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className="th-card p-3"
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    background: "#101B1E",
                    color: "#EDF3EC",
                    borderColor: isDark ? "var(--cv-primary)" : "#2B4142",
                    borderWidth: isDark ? "2px" : "1px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                    <span className="fw-bold">🌙 Escuro · Carvão</span>
                    {isDark && <span className="cv-chip cv-chip-primary">Ativo</span>}
                  </div>
                  <div style={{ height: "42px", borderRadius: "10px", background: "#172528", border: "1px solid #2B4142", padding: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ width: "14px", height: "14px", borderRadius: "50%", background: "#A7D4CB" }} />
                    <span style={{ width: "60%", height: "8px", borderRadius: "99px", background: "#1E3032" }} />
                  </div>
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="cv-display mb-0" style={{ fontSize: "1.3rem" }}>
                Segurança
              </h2>

              <form onSubmit={handlePasswordSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label className="d-block fw-semibold small mb-1">Senha atual</label>
                  <Input
                    type={showPasswords ? "text" : "password"}
                    placeholder="Digite sua senha atual"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    fullWidth
                  />
                </div>
                <div>
                  <label className="d-block fw-semibold small mb-1">Nova senha</label>
                  <Input
                    type={showPasswords ? "text" : "password"}
                    placeholder="Mínimo 8 caracteres, letras e números"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    fullWidth
                  />
                </div>
                <label className="d-flex align-items-center gap-2 cursor-pointer small">
                  <input
                    type="checkbox"
                    checked={showPasswords}
                    onChange={(e) => setShowPasswords(e.target.checked)}
                  />
                  Mostrar senhas enquanto digito
                </label>
                <Button type="submit" variant="primary" size="md" disabled={isChangingPassword}>
                  {isChangingPassword ? "Atualizando..." : "Atualizar senha"}
                </Button>
              </form>

              <div
                className="p-3"
                style={{
                  borderRadius: "var(--r-md)",
                  background: "var(--cv-surface-soft)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div className="fw-semibold">Autenticação em duas etapas (2FA)</div>
                  <small className="text-muted">
                    Ainda não está integrada. A ativação desta opção será disponibilizada quando houver validação real do Supabase Auth.
                  </small>
                </div>
                <span className="cv-chip cv-chip-baixa">Indisponível</span>
              </div>
            </div>
          )}

          {activeTab === "sync" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="cv-display mb-0" style={{ fontSize: "1.3rem" }}>
                Sincronização
              </h2>

              <div className="th-card p-3 small" role="status">
                {isCloudMode
                  ? "Conta Supabase ativa. Entre com a mesma conta no Windows, Android ou web para compartilhar tarefas e alterações entre os aparelhos."
                  : "Esta sessão está em modo local. Para sincronizar aparelhos, entre com uma conta conectada ao Supabase em cada um."}
              </div>

              <label className="d-flex align-items-center gap-2 cursor-pointer small">
                <Switch
                  checked={preferences.autoSync}
                  onChange={(e) => updatePreferences({ autoSync: e.target.checked })}
                />
                Receber alterações dos outros aparelhos conectados à mesma conta
              </label>

              <p className="small text-muted mb-0">
                Se o Realtime do Supabase estiver indisponível, o app busca alterações novas a cada minuto.
              </p>

              <div className="small text-muted">
                Última sincronização:{" "}
                <strong style={{ color: "var(--cv-ink)" }}>
                  {formatRelativeTime(preferences.lastSyncAt)}
                </strong>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <Button variant="primary" size="md" onClick={handleSyncNow}>
                  Sincronizar agora
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setHistoryDrawerOpen(true)}
                >
                  Ver histórico ({syncHistory.length})
                </Button>
              </div>
            </div>
          )}

          {activeTab === "account" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="cv-display mb-0" style={{ fontSize: "1.3rem" }}>
                Conta
              </h2>

              <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label className="d-block fw-semibold small mb-1">Nome completo</label>
                  <Input
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    maxLength={80}
                    required
                    fullWidth
                  />
                </div>
                <div>
                  <label className="d-block fw-semibold small mb-1">E-mail</label>
                  <Input type="email" value={user?.email || ""} disabled fullWidth />
                </div>
                <div className="small text-muted">
                  Membro desde {formatLocalDate(user?.createdAt, preferences.dateFormat)}
                </div>
                <Button type="submit" variant="primary" size="md">
                  Salvar nome
                </Button>
              </form>

              <div
                className="p-3 small"
                style={{
                  background: "var(--cv-info-soft)",
                  color: "var(--cv-info-ink)",
                  borderRadius: "var(--r-md)",
                }}
              >
                <strong>TaskHub:</strong>{" "}
                {isCloudMode
                  ? "Dados sincronizados com Supabase e protegidos por Row Level Security (RLS)."
                  : "Modo local: dados salvos neste aparelho com senha protegida por PBKDF2."}
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <Button variant="outline" size="md" onClick={handleExport}>
                  Exportar backup (JSON)
                </Button>
                <Button variant="danger" size="md" onClick={() => setDeleteModalOpen(true)}>
                  Excluir conta
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Excluir conta"
        size="sm"
      >
        <p className="mb-4">
          Tem certeza que deseja excluir sua conta e apagar todas as tarefas, automações e dispositivos? Essa ação é irreversível.
        </p>
        <div className="d-flex justify-content-end gap-2">
          <Button
            variant="ghost"
            size="md"
            disabled={isDeletingAccount}
            onClick={() => setDeleteModalOpen(false)}
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            size="md"
            disabled={isDeletingAccount}
            onClick={handleDeleteAccount}
          >
            {isDeletingAccount ? "Excluindo..." : "Confirmar exclusão"}
          </Button>
        </div>
      </Modal>

      <ActivityDrawer
        isOpen={historyDrawerOpen}
        onClose={() => setHistoryDrawerOpen(false)}
        initialTab="history"
      />
    </section>
  );
};

export default SettingsPage;
