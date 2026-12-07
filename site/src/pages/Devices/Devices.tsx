import React from "react";
import {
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
  FaAndroid,
  FaApple,
  FaDesktop,
  FaLinux,
  FaPlus,
  FaStar,
  FaWifi,
  FaWindows,
} from "react-icons/fa";
import type { Device } from "../../types";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { formatRelativeTime } from "../../utils/date";
import { sanitizeText } from "../../utils/security";

const OS_META: Record<Device["os"], { label: string; icon: React.ReactNode }> =
  {
    windows: { label: "Windows", icon: <FaWindows className="text-primary" /> },
    android: { label: "Android", icon: <FaAndroid className="text-success" /> },
    ios: { label: "iOS", icon: <FaApple /> },
    linux: { label: "Linux", icon: <FaLinux /> },
    macos: { label: "macOS", icon: <FaApple /> },
  };

function generatePairingCode(): string {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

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
  const [pairingCode, setPairingCode] = React.useState("");
  const [newDeviceName, setNewDeviceName] = React.useState("");
  const [newDeviceOs, setNewDeviceOs] = React.useState<Device["os"]>("windows");
  const [newDeviceMaster, setNewDeviceMaster] = React.useState(false);

  const [detailsDevice, setDetailsDevice] = React.useState<Device | null>(null);
  const [deviceToRemove, setDeviceToRemove] = React.useState<Device | null>(
    null,
  );

  const masterDevice = devices.find((d) => d.type === "master");
  const secondaryDevices = devices.filter((d) => d.type === "secondary");

  const handleOpenPair = () => {
    setPairingCode(generatePairingCode());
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

    showToast(`Dispositivo "${cleanName}" vinculado com sucesso!`, "success");
    setPairModalOpen(false);
  };

  const handleConfirmRemove = () => {
    if (!deviceToRemove) return;
    removeDevice(deviceToRemove.id);
    showToast(`Dispositivo "${deviceToRemove.name}" desvinculado.`, "info");
    setDeviceToRemove(null);
  };

  return (
    <div className="animate-fade-in-down">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="page-title mb-1">Meus Dispositivos</h1>
          <p className="page-subtitle mb-0">
            Gerencie os dispositivos pareados e o computador principal de
            execução
          </p>
        </div>
        <Button variant="primary" onClick={handleOpenPair}>
          <FaPlus className="me-1" />
          Vincular dispositivo
        </Button>
      </div>

      {/* Dispositivo Principal */}
      <Card className="mb-4 th-master-device-card">
        <Card.Body>
          <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-card-icon primary">
                <FaWifi />
              </div>
              <div>
                <div className="d-flex align-items-center gap-2">
                  <h5 className="mb-0">Dispositivo Principal</h5>
                  <Badge bg="primary">
                    <FaStar className="me-1" size={10} /> Master
                  </Badge>
                </div>
                <p className="mb-0 text-muted mt-1">
                  {masterDevice ? (
                    <>
                      <strong>{masterDevice.name}</strong> &bull;{" "}
                      {OS_META[masterDevice.os].label}
                      {masterDevice.agentVersion
                        ? ` • App v${masterDevice.agentVersion}`
                        : ""}
                    </>
                  ) : (
                    "Nenhum dispositivo principal definido"
                  )}
                </p>
              </div>
            </div>

            {masterDevice && (
              <div className="text-sm-end">
                <Badge
                  bg={masterDevice.connected ? "success" : "danger"}
                  className="mb-1"
                >
                  {masterDevice.connected ? "Online" : "Offline"}
                </Badge>
                <div className="small text-muted">
                  Última conexão:{" "}
                  {formatRelativeTime(masterDevice.lastConnected)}
                </div>
                <Button
                  variant="link"
                  size="sm"
                  className="p-0 mt-1 text-decoration-none"
                  onClick={() => toggleDeviceConnection(masterDevice.id)}
                >
                  {masterDevice.connected ? "Simular desconexão" : "Reconectar"}
                </Button>
              </div>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Dispositivos Secundários */}
      <Card className="mb-4">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Dispositivos Secundários</h5>
          <Badge bg="secondary">{secondaryDevices.length}</Badge>
        </Card.Header>
        <Card.Body className="p-0">
          {secondaryDevices.length === 0 ? (
            <div className="empty-state py-4">
              <div className="empty-state-icon">
                <FaDesktop />
              </div>
              <p className="text-muted mb-2">
                Nenhum dispositivo secundário vinculado.
              </p>
              <Button
                size="sm"
                variant="outline-primary"
                onClick={handleOpenPair}
              >
                <FaPlus className="me-1" /> Vincular agora
              </Button>
            </div>
          ) : (
            <Table responsive hover className="mb-0 align-middle">
              <thead>
                <tr>
                  <th>Dispositivo</th>
                  <th>Sistema</th>
                  <th>Status</th>
                  <th>Última conexão</th>
                  <th className="text-end">Ações</th>
                </tr>
              </thead>
              <tbody>
                {secondaryDevices.map((device) => (
                  <tr key={device.id}>
                    <td className="fw-semibold">{device.name}</td>
                    <td>
                      <span className="d-inline-flex align-items-center gap-2">
                        {OS_META[device.os].icon}
                        {OS_META[device.os].label}
                      </span>
                    </td>
                    <td>
                      <Badge bg={device.connected ? "success" : "secondary"}>
                        {device.connected ? "Conectado" : "Desconectado"}
                      </Badge>
                    </td>
                    <td className="text-muted">
                      {formatRelativeTime(device.lastConnected)}
                    </td>
                    <td className="text-end">
                      <Dropdown align="end">
                        <Dropdown.Toggle
                          variant="outline-secondary"
                          size="sm"
                          aria-label={`Ações para ${device.name}`}
                        >
                          ⋮
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item
                            onClick={() => setDetailsDevice(device)}
                          >
                            Detalhes
                          </Dropdown.Item>
                          <Dropdown.Item
                            onClick={() => toggleDeviceConnection(device.id)}
                          >
                            {device.connected ? "Desconectar" : "Conectar"}
                          </Dropdown.Item>
                          <Dropdown.Item
                            onClick={() => {
                              setMasterDevice(device.id);
                              showToast(
                                `${device.name} agora é o dispositivo principal.`,
                                "success",
                              );
                            }}
                          >
                            Definir como Principal
                          </Dropdown.Item>
                          <Dropdown.Divider />
                          <Dropdown.Item
                            className="text-danger"
                            onClick={() => setDeviceToRemove(device)}
                          >
                            Desvincular
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Status Geral */}
      <Row className="g-3">
        <Col xs={12} md={4}>
          <div className="stat-card text-center">
            <div className="stat-card-title">Online</div>
            <div className="stat-card-value text-success">
              {devices.filter((d) => d.connected).length}
            </div>
          </div>
        </Col>
        <Col xs={12} md={4}>
          <div className="stat-card text-center">
            <div className="stat-card-title">Offline</div>
            <div className="stat-card-value text-danger">
              {devices.filter((d) => !d.connected).length}
            </div>
          </div>
        </Col>
        <Col xs={12} md={4}>
          <div className="stat-card text-center">
            <div className="stat-card-title">Total pareados</div>
            <div className="stat-card-value text-primary">{devices.length}</div>
          </div>
        </Col>
      </Row>

      {/* Modal Vincular Dispositivo */}
      <Modal
        show={pairModalOpen}
        onHide={() => setPairModalOpen(false)}
        centered
      >
        <Form onSubmit={handleAddDevice}>
          <Modal.Header closeButton>
            <Modal.Title>Vincular Novo Dispositivo</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="p-3 rounded border text-center mb-3">
              <small className="text-muted d-block mb-1">
                Código temporário de pareamento
              </small>
              <div className="fs-3 fw-bold letter-spacing-2 text-primary">
                {pairingCode}
              </div>
            </div>

            <Form.Group className="mb-3" controlId="deviceName">
              <Form.Label>Nome do dispositivo *</Form.Label>
              <Form.Control
                type="text"
                placeholder="Ex.: Notebook Pessoal"
                value={newDeviceName}
                onChange={(e) => setNewDeviceName(e.target.value)}
                maxLength={60}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="deviceOs">
              <Form.Label>Sistema operacional</Form.Label>
              <Form.Select
                value={newDeviceOs}
                onChange={(e) => setNewDeviceOs(e.target.value as Device["os"])}
              >
                <option value="windows">Windows</option>
                <option value="linux">Linux</option>
                <option value="macos">macOS</option>
                <option value="android">Android</option>
                <option value="ios">iOS</option>
              </Form.Select>
            </Form.Group>

            <Form.Check
              type="switch"
              id="deviceMasterSwitch"
              label="Definir como dispositivo principal"
              checked={newDeviceMaster}
              onChange={(e) => setNewDeviceMaster(e.target.checked)}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline-secondary"
              onClick={() => setPairModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              Concluir pareamento
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Detalhes */}
      <Modal
        show={!!detailsDevice}
        onHide={() => setDetailsDevice(null)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Detalhes do Dispositivo</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {detailsDevice && (
            <div className="d-flex flex-column gap-2">
              <div>
                <strong>Nome:</strong> {detailsDevice.name}
              </div>
              <div>
                <strong>Tipo:</strong>{" "}
                {detailsDevice.type === "master" ? "Principal" : "Secundário"}
              </div>
              <div>
                <strong>Sistema:</strong> {OS_META[detailsDevice.os].label}
              </div>
              <div>
                <strong>Versão do app:</strong>{" "}
                {detailsDevice.agentVersion || "N/A"}
              </div>
              <div>
                <strong>Última atividade:</strong>{" "}
                {formatRelativeTime(detailsDevice.lastConnected)}
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={() => setDetailsDevice(null)}>
            Fechar
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal Confirmar Desvinculação */}
      <Modal
        show={!!deviceToRemove}
        onHide={() => setDeviceToRemove(null)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Desvincular Dispositivo</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Deseja remover o acesso do dispositivo{" "}
          <strong>{deviceToRemove?.name}</strong>?
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => setDeviceToRemove(null)}
          >
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleConfirmRemove}>
            Desvincular
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default DevicesPage;
