import React from "react";
import type { Device } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { formatRelativeTime } from "../../utils/date";
import { sanitizeText } from "../../utils/security";
import { Button } from "../../components/Native/Button";
import { Input } from "../../components/Native/Input";
import { Modal } from "../../components/Native/Modal";
import { Select } from "../../components/Native/Select";
import { Switch } from "../../components/Native/Switch";

const OS_META: Record<Device["os"], { label: string }> = {
  windows: { label: "Windows" },
  android: { label: "Android" },
  ios: { label: "iOS" },
  linux: { label: "Linux" },
  macos: { label: "macOS" },
};

const DevicesPage: React.FC = () => {
  const {
    devices,
    addDevice,
    setMasterDevice,
    toggleDeviceConnection,
    removeDevice,
  } = useData();
  const { showToast } = useToast();

  const [pairModalOpen, setPairModalOpen] = React.useState(false);
  const [newDeviceName, setNewDeviceName] = React.useState("");
  const [newDeviceOs, setNewDeviceOs] = React.useState<Device["os"]>("windows");
  const [newDeviceMaster, setNewDeviceMaster] = React.useState(false);

  const [detailsDevice, setDetailsDevice] = React.useState<Device | null>(null);
  const [deviceToRemove, setDeviceToRemove] = React.useState<Device | null>(null);
  const [deviceToToggle, setDeviceToToggle] = React.useState<Device | null>(null);

  const masterDevice = devices.find((d) => d.type === "master");
  const secondaryDevices = devices.filter((d) => d.type === "secondary");

  const handleOpenPair = () => {
    setNewDeviceName("");
    setNewDeviceOs("windows");
    setNewDeviceMaster(false);
    setPairModalOpen(true);
  };

  const handleAddDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(newDeviceName, 60);
    if (cleanName.length < 2) {
      showToast("Informe um nome válido para o dispositivo.", "warning");
      return;
    }

    addDevice({
      name: cleanName,
      type: newDeviceMaster ? "master" : "secondary",
      connected: true,
      agentVersion: "1.0.0",
      os: newDeviceOs,
      isActive: true,
    });

    showToast(`"${cleanName}" adicionado à lista desta conta.`, "success");
    setPairModalOpen(false);
  };

  const handleConfirmRemove = () => {
    if (!deviceToRemove) return;
    removeDevice(deviceToRemove.id);
    showToast(`"${deviceToRemove.name}" removido da lista.`, "info");
    setDeviceToRemove(null);
  };

  const handleConfirmToggle = () => {
    if (!deviceToToggle) return;
    toggleDeviceConnection(deviceToToggle.id);
    showToast(
      deviceToToggle.connected
        ? `"${deviceToToggle.name}" pausado na lista.`
        : `"${deviceToToggle.name}" ativado na lista.`,
      "info",
    );
    setDeviceToToggle(null);
  };

  return (
    <section className="animate-fade-in-down" aria-labelledby="devices-title">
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
          <h1 id="devices-title" className="page-title">
            Meus Dispositivos
          </h1>
          <p className="page-subtitle mt-1">
            Gerencie a lista de aparelhos desta conta. Para sincronizar dados, entre nela nos outros dispositivos.
          </p>
        </div>

        <button
          type="button"
          className="th-btn th-btn-accent"
          style={{ padding: "0 18px" }}
          onClick={handleOpenPair}
        >
          + Adicionar aparelho
        </button>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        {/* Dispositivo Principal */}
        <article
          className="cv-focus-card"
          style={{ borderLeftColor: "var(--cv-primary)" }}
          aria-labelledby="master-device-heading"
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <span className="cv-chip cv-chip-primary">★ Dispositivo principal</span>
                {masterDevice && (
                  <span className={`cv-chip ${masterDevice.connected ? "cv-chip-success" : "cv-chip-urgente"}`}>
                    {masterDevice.connected ? "Ativo na lista" : "Pausado na lista"}
                  </span>
                )}
              </div>

              <h2 id="master-device-heading" className="cv-display" style={{ margin: "0 0 4px", fontSize: "1.35rem" }}>
                {masterDevice ? masterDevice.name : "Nenhum dispositivo principal definido"}
              </h2>

              <p className="mb-0 small text-muted">
                {masterDevice ? (
                  <>
                    {OS_META[masterDevice.os].label}
                    {masterDevice.agentVersion ? ` · App v${masterDevice.agentVersion}` : ""} ·
                    adicionado {formatRelativeTime(masterDevice.lastConnected)}
                  </>
                ) : (
                  "Defina um computador principal para executar suas automações."
                )}
              </p>
            </div>

            {masterDevice && (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDetailsDevice(masterDevice)}
                >
                  Detalhes
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDeviceToToggle(masterDevice)}
                >
                  {masterDevice.connected ? "Pausar" : "Ativar"}
                </Button>
              </div>
            )}
          </div>
        </article>

        {/* Dispositivos Secundários */}
        <article className="th-card p-4" aria-labelledby="secondary-devices-heading">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 id="secondary-devices-heading" className="cv-display" style={{ margin: 0, fontSize: "1.2rem" }}>
              Dispositivos secundários
            </h2>
            <span className="cv-chip cv-chip-baixa cv-tabular">{secondaryDevices.length}</span>
          </div>

          {secondaryDevices.length === 0 ? (
            <div className="text-center py-4">
              <p className="cv-display mb-1" style={{ fontSize: "1.1rem" }}>
                Nenhum outro dispositivo vinculado
              </p>
              <p className="text-muted small mb-3">
                Entre com a mesma conta TaskHub nos outros aparelhos para receber suas tarefas e alterações. Esta lista é apenas para organização.
              </p>
              <Button variant="outline" size="sm" onClick={handleOpenPair}>
                Adicionar aparelho à lista
              </Button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {secondaryDevices.map((device) => (
                <div
                  key={device.id}
                  className="cv-task-row"
                  style={{ flexWrap: "wrap" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: "200px" }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{device.name}</div>
                      <div className="small text-muted">
                        {OS_META[device.os].label} · {device.connected ? "Ativo na lista" : "Pausado"} ·{" "}
                        adicionado {formatRelativeTime(device.lastConnected)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setMasterDevice(device.id);
                        showToast(`"${device.name}" agora é o dispositivo principal.`, "success");
                      }}
                    >
                      Tornar principal
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeviceToToggle(device)}
                    >
                      {device.connected ? "Pausar" : "Ativar"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDetailsDevice(device)}
                    >
                      Detalhes
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      style={{ color: "var(--cv-danger-ink)" }}
                      onClick={() => setDeviceToRemove(device)}
                    >
                      Remover
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        {/* Resumo */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px",
          }}
        >
          <div className="th-card p-3">
            <div className="cv-stat-label">Ativos na lista</div>
            <div className="cv-display cv-tabular" style={{ fontSize: "1.65rem", fontWeight: 700, color: "var(--cv-success-ink)" }}>
              {devices.filter((d) => d.connected).length}
            </div>
          </div>
          <div className="th-card p-3">
            <div className="cv-stat-label">Pausados</div>
            <div className="cv-display cv-tabular" style={{ fontSize: "1.65rem", fontWeight: 700 }}>
              {devices.filter((d) => !d.connected).length}
            </div>
          </div>
          <div className="th-card p-3">
            <div className="cv-stat-label">Total na conta</div>
            <div className="cv-display cv-tabular" style={{ fontSize: "1.65rem", fontWeight: 700 }}>
              {devices.length}
            </div>
          </div>
        </div>
      </div>

      {/* Device list entry; account login enables cross-device data sync. */}
      <Modal
        isOpen={pairModalOpen}
        onClose={() => setPairModalOpen(false)}
        title="Adicionar aparelho à lista"
        size="md"
      >
        <form onSubmit={handleAddDevice}>
          <div
            className="p-3 mb-3 text-center"
            style={{
              background: "var(--cv-surface-soft)",
              border: "1px solid var(--cv-border)",
              borderRadius: "var(--r-md)",
            }}
          >
            <p className="mb-0 text-start">
              Para sincronizar dados, instale o TaskHub no outro aparelho e entre com esta mesma conta Supabase. O registro abaixo só organiza a lista de aparelhos.
            </p>
          </div>

          <div className="mb-3">
            <label className="d-block fw-semibold small mb-1">Nome do dispositivo *</label>
            <Input
              placeholder="Ex.: Notebook Pessoal"
              value={newDeviceName}
              onChange={(e) => setNewDeviceName(e.target.value)}
              maxLength={60}
              required
              fullWidth
            />
          </div>

          <div className="mb-3">
            <label className="d-block fw-semibold small mb-1">Sistema operacional</label>
            <Select
              options={[
                { value: "windows", label: "Windows" },
                { value: "linux", label: "Linux" },
                { value: "macos", label: "macOS" },
                { value: "android", label: "Android" },
                { value: "ios", label: "iOS" },
              ]}
              value={newDeviceOs}
              onChange={(e) => setNewDeviceOs(e.target.value as Device["os"])}
              fullWidth
            />
          </div>

          <div className="mb-4">
            <label className="d-flex align-items-center gap-2 cursor-pointer mb-0 small">
              <Switch
                checked={newDeviceMaster}
                onChange={(e) => setNewDeviceMaster(e.target.checked)}
              />
              Definir como dispositivo principal
            </label>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <Button type="button" variant="ghost" size="md" onClick={() => setPairModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="md">
              Adicionar à lista
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details modal */}
      <Modal
        isOpen={!!detailsDevice}
        onClose={() => setDetailsDevice(null)}
        title="Detalhes do dispositivo"
        size="sm"
      >
        {detailsDevice && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Nome</span>
              <span className="fw-semibold">{detailsDevice.name}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Papel</span>
              <span>{detailsDevice.type === "master" ? "Principal" : "Secundário"}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Sistema</span>
              <span>{OS_META[detailsDevice.os].label}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Versão do app</span>
              <span className="cv-tabular">{detailsDevice.agentVersion || "N/A"}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Última atividade</span>
              <span>{formatRelativeTime(detailsDevice.lastConnected)}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Pause/resume a device list entry */}
      <Modal
        isOpen={!!deviceToToggle}
        onClose={() => setDeviceToToggle(null)}
        title={deviceToToggle?.connected ? "Pausar aparelho na lista" : "Ativar aparelho na lista"}
        size="sm"
      >
        <p className="mb-4">
          {`Alterar o estado de "${deviceToToggle?.name}" nesta lista? Isso não desconecta a conta nem pausa a sincronização de dados.`}
        </p>
        <div className="d-flex justify-content-end gap-2">
          <Button variant="ghost" size="md" onClick={() => setDeviceToToggle(null)}>
            Cancelar
          </Button>
          <Button variant="primary" size="md" onClick={handleConfirmToggle}>
            Confirmar
          </Button>
        </div>
      </Modal>

      {/* Remove confirmation */}
      <Modal
        isOpen={!!deviceToRemove}
        onClose={() => setDeviceToRemove(null)}
        title="Desvincular dispositivo"
        size="sm"
      >
        <p className="mb-4">
          Remover <strong>{deviceToRemove?.name}</strong> desta lista? A sincronização da conta continua nos aparelhos em que ela estiver conectada.
        </p>
        <div className="d-flex justify-content-end gap-2">
          <Button variant="ghost" size="md" onClick={() => setDeviceToRemove(null)}>
            Cancelar
          </Button>
          <Button variant="danger" size="md" onClick={handleConfirmRemove}>
            Remover da lista
          </Button>
        </div>
      </Modal>
    </section>
  );
};

export default DevicesPage;
