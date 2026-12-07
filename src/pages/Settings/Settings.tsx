import React from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  InputGroup,
  ListGroup,
  Modal,
  Row,
} from "react-bootstrap";
import {
  FaBell,
  FaCloud,
  FaDownload,
  FaEye,
  FaEyeSlash,
  FaMoon,
  FaPalette,
  FaPowerOff,
  FaShieldAlt,
  FaSun,
  FaSyncAlt,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { formatLocalDate, formatRelativeTime } from "../../utils/date";
import type { UserPreferences } from "../../types";

const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isCloudMode, updateProfile, changePassword, deleteAccount } =
    useAuth();
  const {
    preferences,
    syncHistory,
    updatePreferences,
    triggerSync,
    exportUserData,
  } = useData();
  const { isDark, setTheme } = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = React.useState<
    "general" | "appearance" | "security" | "sync" | "account"
  >("general");

  // Segurança - Alteração de senha
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [isChangingPassword, setIsChangingPassword] = React.useState(false);

  // Conta
  const [profileName, setProfileName] = React.useState(user?.name || "");
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = React.useState(false);
  const [historyModalOpen, setHistoryModalOpen] = React.useState(false);

  React.useEffect(() => {
    setProfileName(user?.name || "");
  }, [user?.name]);

  const tabs = [
    { id: "general" as const, name: "Geral", icon: FaBell },
    { id: "appearance" as const, name: "Aparência", icon: FaPalette },
    { id: "security" as const, name: "Segurança", icon: FaShieldAlt },
    { id: "sync" as const, name: "Sincronização", icon: FaCloud },
    { id: "account" as const, name: "Conta", icon: FaPowerOff },
  ];

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      showToast("Senha atualizada com segurança!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Erro ao atualizar senha.",
        "danger",
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      updateProfile(profileName);
      showToast("Perfil atualizado!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Erro ao salvar perfil.",
        "warning",
      );
    }
  };

  const handleSyncNow = () => {
    const log = triggerSync();
    showToast(
      log.summary,
      log.status === "success" ? "success" : "warning",
      "Sincronização",
    );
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
    showToast("Backup JSON exportado com sucesso.", "success");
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
    <div className="animate-fade-in-down">
      <div className="mb-4">
        <h1 className="page-title mb-1">Configurações</h1>
        <p className="page-subtitle mb-0">
          Personalize aparência, preferências regionais, segurança e
          sincronização
        </p>
      </div>

      <Row className="g-4">
        <Col xs={12} md={3}>
          <div className="d-flex flex-column gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Button
                  key={tab.id}
                  variant={
                    activeTab === tab.id ? "primary" : "outline-secondary"
                  }
                  onClick={() => setActiveTab(tab.id)}
                  className="d-flex align-items-center justify-content-start gap-2"
                >
                  <Icon />
                  {tab.name}
                </Button>
              );
            })}
          </div>
        </Col>

        <Col xs={12} md={9}>
          <Card>
            <Card.Body className="p-4">
              {activeTab === "general" && (
                <>
                  <h4 className="mb-4">Configurações Gerais</h4>

                  <Row className="g-3 mb-4">
                    <Col sm={6}>
                      <Form.Group controlId="prefLanguage">
                        <Form.Label>Idioma</Form.Label>
                        <Form.Select
                          value={preferences.language}
                          onChange={(e) => {
                            updatePreferences({
                              language: e.target
                                .value as UserPreferences["language"],
                            });
                            showToast(
                              "Preferência de idioma salva.",
                              "success",
                            );
                          }}
                        >
                          <option value="pt-BR">Português (Brasil)</option>
                          <option value="en-US">English (US)</option>
                          <option value="es-ES">Español</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>

                    <Col sm={6}>
                      <Form.Group controlId="prefTimezone">
                        <Form.Label>Fuso horário</Form.Label>
                        <Form.Select
                          value={preferences.timezone}
                          onChange={(e) => {
                            updatePreferences({ timezone: e.target.value });
                            showToast("Fuso horário atualizado.", "success");
                          }}
                        >
                          <option value="America/Sao_Paulo">
                            America/Sao_Paulo (GMT-3)
                          </option>
                          <option value="UTC">UTC</option>
                          <option value="Europe/London">Europe/London</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  </Row>

                  <Row className="g-3 mb-4">
                    <Col sm={6}>
                      <Form.Group controlId="prefDateFormat">
                        <Form.Label>Formato de data</Form.Label>
                        <Form.Select
                          value={preferences.dateFormat}
                          onChange={(e) => {
                            updatePreferences({
                              dateFormat: e.target
                                .value as UserPreferences["dateFormat"],
                            });
                            showToast("Formato de data salvo.", "success");
                          }}
                        >
                          <option value="dd/MM/yyyy">dd/MM/yyyy</option>
                          <option value="MM/dd/yyyy">MM/dd/yyyy</option>
                          <option value="yyyy-MM-dd">yyyy-MM-dd</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>

                    <Col sm={6}>
                      <Form.Group controlId="prefTimeFormat">
                        <Form.Label>Formato de hora</Form.Label>
                        <Form.Select
                          value={preferences.timeFormat}
                          onChange={(e) => {
                            updatePreferences({
                              timeFormat: e.target
                                .value as UserPreferences["timeFormat"],
                            });
                            showToast("Formato de hora salvo.", "success");
                          }}
                        >
                          <option value="24h">24 horas</option>
                          <option value="12h">12 horas (AM/PM)</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  </Row>

                  <Form.Check
                    type="switch"
                    id="prefNotifications"
                    label="Exibir notificações de tarefas e automações"
                    checked={preferences.notifications}
                    onChange={(e) =>
                      updatePreferences({ notifications: e.target.checked })
                    }
                  />
                </>
              )}

              {activeTab === "appearance" && (
                <>
                  <h4 className="mb-4">Aparência</h4>
                  <Form.Group className="mb-4">
                    <Form.Label>Tema da interface</Form.Label>
                    <div className="d-flex gap-3">
                      <Button
                        variant={!isDark ? "primary" : "outline-secondary"}
                        onClick={() => setTheme("light")}
                        className="flex-grow-1 d-flex align-items-center justify-content-center gap-2 py-2"
                      >
                        <FaSun /> Claro
                      </Button>
                      <Button
                        variant={isDark ? "primary" : "outline-secondary"}
                        onClick={() => setTheme("dark")}
                        className="flex-grow-1 d-flex align-items-center justify-content-center gap-2 py-2"
                      >
                        <FaMoon /> Escuro
                      </Button>
                    </div>
                  </Form.Group>

                  <Alert variant="info" className="mb-0">
                    <strong>Tema ativo: </strong>
                    {isDark ? "Modo Escuro" : "Modo Claro"} (salvo
                    automaticamente no navegador).
                  </Alert>
                </>
              )}

              {activeTab === "security" && (
                <>
                  <h4 className="mb-4">Segurança</h4>

                  <Form onSubmit={handlePasswordSubmit} className="mb-4">
                    <Form.Group className="mb-3" controlId="currentPassword">
                      <Form.Label>Senha atual</Form.Label>
                      <InputGroup>
                        <Form.Control
                          type={showPasswords ? "text" : "password"}
                          placeholder="Digite sua senha atual"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          required
                        />
                        <Button
                          type="button"
                          variant="outline-secondary"
                          onClick={() => setShowPasswords((prev) => !prev)}
                          aria-label={
                            showPasswords ? "Ocultar senhas" : "Mostrar senhas"
                          }
                        >
                          {showPasswords ? <FaEyeSlash /> : <FaEye />}
                        </Button>
                      </InputGroup>
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="newPassword">
                      <Form.Label>Nova senha</Form.Label>
                      <Form.Control
                        type={showPasswords ? "text" : "password"}
                        placeholder="Mínimo 8 caracteres, letras e números"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                    </Form.Group>

                    <Button
                      type="submit"
                      variant="primary"
                      disabled={isChangingPassword}
                    >
                      {isChangingPassword
                        ? "Atualizando..."
                        : "Atualizar senha"}
                    </Button>
                  </Form>

                  <hr className="my-4" />

                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold">
                        Autenticação em duas etapas (2FA)
                      </div>
                      <small className="text-muted">
                        Adiciona proteção extra no pareamento de novos
                        dispositivos.
                      </small>
                    </div>
                    <Button
                      variant={
                        preferences.twoFactorEnabled
                          ? "success"
                          : "outline-primary"
                      }
                      size="sm"
                      onClick={() => {
                        const next = !preferences.twoFactorEnabled;
                        updatePreferences({ twoFactorEnabled: next });
                        showToast(
                          next
                            ? "2FA ativado para sua conta."
                            : "2FA desativado.",
                          next ? "success" : "info",
                        );
                      }}
                    >
                      {preferences.twoFactorEnabled ? "Ativado" : "Ativar"}
                    </Button>
                  </div>
                </>
              )}

              {activeTab === "sync" && (
                <>
                  <h4 className="mb-4">Sincronização</h4>

                  <Form.Check
                    type="switch"
                    id="auto-sync"
                    className="mb-3"
                    label="Sincronizar automaticamente quando houver conexão"
                    checked={preferences.autoSync}
                    onChange={(e) =>
                      updatePreferences({ autoSync: e.target.checked })
                    }
                  />

                  <Form.Group className="mb-4" controlId="syncInterval">
                    <Form.Label>Frequência de sincronização</Form.Label>
                    <Form.Select
                      value={preferences.syncIntervalMinutes}
                      onChange={(e) =>
                        updatePreferences({
                          syncIntervalMinutes: Number(e.target.value),
                        })
                      }
                    >
                      <option value={5}>A cada 5 minutos</option>
                      <option value={15}>A cada 15 minutos</option>
                      <option value={30}>A cada 30 minutos</option>
                      <option value={60}>A cada hora</option>
                      <option value={0}>Apenas manualmente</option>
                    </Form.Select>
                  </Form.Group>

                  <p className="small text-muted mb-3">
                    Última sincronização:{" "}
                    <strong>
                      {formatRelativeTime(preferences.lastSyncAt)}
                    </strong>
                  </p>

                  <div className="d-flex flex-wrap gap-2">
                    <Button variant="primary" onClick={handleSyncNow}>
                      <FaSyncAlt className="me-1" /> Sincronizar agora
                    </Button>
                    <Button
                      variant="outline-secondary"
                      onClick={() => setHistoryModalOpen(true)}
                    >
                      Ver histórico ({syncHistory.length})
                    </Button>
                  </div>
                </>
              )}

              {activeTab === "account" && (
                <>
                  <h4 className="mb-4">Conta</h4>

                  <Form onSubmit={handleSaveProfile} className="mb-4">
                    <Form.Group className="mb-3" controlId="accountName">
                      <Form.Label>Nome completo</Form.Label>
                      <Form.Control
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        maxLength={80}
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="accountEmail">
                      <Form.Label>E-mail</Form.Label>
                      <Form.Control
                        type="email"
                        value={user?.email || ""}
                        disabled
                      />
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label>Membro desde</Form.Label>
                      <p className="mb-0 text-muted">
                        {formatLocalDate(
                          user?.createdAt,
                          preferences.dateFormat,
                        )}
                      </p>
                    </Form.Group>

                    <Button type="submit" variant="primary">
                      Salvar nome
                    </Button>
                  </Form>

                  <Alert variant="info" className="mb-4">
                    <Badge bg="info" className="me-2">
                      TaskHub v1.1
                    </Badge>
                    {isCloudMode
                      ? "Dados sincronizados com Supabase e protegidos por Row Level Security (RLS)."
                      : "Modo local: dados neste navegador, com senha protegida por PBKDF2 (Web Crypto)."}
                  </Alert>

                  <div className="d-flex flex-wrap gap-2">
                    <Button variant="outline-secondary" onClick={handleExport}>
                      <FaDownload className="me-1" /> Exportar dados (JSON)
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => setDeleteModalOpen(true)}
                    >
                      Excluir conta
                    </Button>
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Histórico de sincronização */}
      <Modal
        show={historyModalOpen}
        onHide={() => setHistoryModalOpen(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Histórico de Sincronização</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {syncHistory.length === 0 ? (
            <p className="text-muted mb-0">Nenhum registro encontrado.</p>
          ) : (
            <ListGroup variant="flush">
              {syncHistory.map((item) => (
                <ListGroup.Item
                  key={item.id}
                  className="d-flex justify-content-between align-items-start gap-3 px-0"
                >
                  <div>
                    <div className="fw-medium">{item.summary}</div>
                    <small className="text-muted">
                      {formatRelativeTime(item.timestamp)}
                    </small>
                  </div>
                  <Badge bg={item.status === "success" ? "success" : "warning"}>
                    {item.status === "success" ? "Sucesso" : "Aviso"}
                  </Badge>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={() => setHistoryModalOpen(false)}>
            Fechar
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Confirmar exclusão de conta */}
      <Modal
        show={deleteModalOpen}
        onHide={() => setDeleteModalOpen(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Excluir conta</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Tem certeza que deseja excluir sua conta e apagar todas as tarefas,
          automações e dispositivos? Esta ação é irreversível.
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => setDeleteModalOpen(false)}
            disabled={isDeletingAccount}
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={handleDeleteAccount}
            disabled={isDeletingAccount}
          >
            {isDeletingAccount ? "Excluindo..." : "Confirmar exclusão"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default SettingsPage;
