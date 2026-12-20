import {FiSliders,FiSun,FiShield,FiRefreshCw,FiUser,FiMoon,FiCheckCircle} from "react-icons/fi";
import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { formatLocalDate } from "../../utils/date";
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
  { icon:FiSliders, id: "general" as const, name: "Geral" },
  { icon:FiSun, id: "appearance" as const, name: "Aparência" },
  { icon:FiShield, id: "security" as const, name: "Segurança" },
  { icon:FiRefreshCw, id: "sync" as const, name: "Sincronização" },
  { icon:FiUser, id: "account" as const, name: "Conta" },
];

const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isCloudMode, updateProfile, changePassword, deleteAccount } = useAuth();
  const { syncStatus, preferences, syncHistory, updatePreferences, triggerSync, exportUserData } = useData();
  const { isDark, setTheme } = useTheme();
  const { showToast } = useToast();

  const [params]=useSearchParams();
  const [activeTab, setActiveTab] = React.useState<
    "general" | "appearance" | "security" | "sync" | "account"
  >(params.get("section")==="sync"?"sync":"general");
  React.useEffect(()=>{if(params.get("section")==="sync")setActiveTab("sync")},[params]);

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
      showToast("Nome atualizado.", "success");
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
          Gerencie sua conta e personalize o TaskHub.
        </p>
      </header>

      <div className="settings-grid">
        <Select className="settings-mobile" aria-label="Seção das configurações" value={activeTab}
          options={SETTINGS_TABS.map(t=>({value:t.id,label:t.name}))}
          onChange={event=>setActiveTab(event.target.value as typeof activeTab)}/>
        {/* Navegação das abas */}
        <nav
          aria-label="Seções de configuração"
          className="th-card p-2"

        >
          {SETTINGS_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active} onClick={() => setActiveTab(tab.id)}
                className={`cv-nav-link ${active ? "active" : ""}`}
                style={{ border: "none", background: active ? undefined : "transparent", width: "100%", textAlign: "left", cursor: "pointer" }}
              >
                <tab.icon size={17}/> {tab.name}
              </button>
            );
          })}
        </nav>

        {/* Painel de conteúdo */}
        <div className="th-card p-4">
          {activeTab === "general" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="cv-display mb-0" style={{ fontSize: "1.3rem" }}>
                Preferências gerais
              </h2>

              <div>
                <Select label="Idioma"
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
                <Select label="Fuso horário"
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
                <Select label="Formato de data"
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
                <Select label="Formato de hora"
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

              <Switch label="Exibir notificações de tarefas e automações"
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
                Escolha um tema para este aparelho. Sua preferência é salva automaticamente.
              </p>
              <div className="theme-previews">
                {(["light","dark"] as const).map(mode=>{
                  const selected = isDark === (mode === "dark");
                  return <button key={mode} type="button" aria-pressed={selected} onClick={()=>setTheme(mode)}>
                    <span className="theme-sample" data-theme={mode}><span/><span/><span/></span>
                    <span>{mode==="light"? <><FiSun/> Claro</>:<><FiMoon/> Escuro</>}{selected && <FiCheckCircle className="ms-auto"/>}</span>
                  </button>
                })}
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
                  <Input label="Senha atual"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Digite sua senha atual"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    fullWidth
                  />
                </div>
                <div>
                  <Input label="Nova senha"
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

              {isCloudMode && <Switch label="Receber alterações dos outros aparelhos conectados à mesma conta"
                  checked={preferences.autoSync}
                  onChange={(e) => updatePreferences({ autoSync: e.target.checked })}
                />}

              {isCloudMode && <div className="sync-stats" aria-live="polite">
                <strong>{({idle:"Conectado",syncing:"Sincronizando…",offline:"Sem internet",retry:"Nova tentativa agendada",storage:"Falha ao gravar neste aparelho"})[syncStatus.state]}</strong>
                <span>{syncStatus.pending} {syncStatus.pending===1?"alteração pendente":"alterações pendentes"}</span>
                <span>{syncStatus.mode==="incremental"?"Sincronização incremental":syncStatus.mode==="legacy"?"Modo compatível":"Verificando conexão"} · {syncStatus.realtime?"Tempo real ativo":preferences.autoSync?"Tempo real indisponível":"Recebimento automático pausado"}</span>
                <span>Última sincronização bem-sucedida · {syncStatus.lastSuccess ? new Date(syncStatus.lastSuccess).toLocaleString("pt-BR") : "Ainda sem confirmação"}</span>
                <hr/>
                <strong>Uso nesta sessão</strong>
                <span>{syncStatus.requests} requisições · {syncStatus.failures} falhas</span>
                <span>{(syncStatus.received/1024).toLocaleString("pt-BR",{maximumFractionDigits:1})} KB de dados recebidos (estimativa)</span>
                <small>Considera as respostas de dados deste aparelho. O tráfego faturado e o espaço do banco são medidos pelo Supabase.</small>
              </div>}

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {isCloudMode && <Button variant="primary" size="md" onClick={handleSyncNow} disabled={syncStatus.state==="syncing"}>
                  Sincronizar agora
                </Button>}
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
                  <Input label="Nome completo"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    maxLength={80}
                    required
                    fullWidth
                  />
                </div>
                <div>
                  <Input label="E-mail" type="email" value={user?.email || ""} disabled fullWidth />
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
