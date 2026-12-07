import React from "react";
import {
  Navbar as BootstrapNavbar,
  Nav,
  Container,
  Dropdown,
  Button,
} from "react-bootstrap";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaCheckSquare,
  FaCog,
  FaHome,
  FaLaptop,
  FaMoon,
  FaRobot,
  FaSignOutAlt,
  FaSun,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useData } from "../../context/DataContext";

const menuItems = [
  { path: "/dashboard", label: "Início", icon: FaHome },
  { path: "/tasks", label: "Tarefas", icon: FaCheckSquare },
  { path: "/calendar", label: "Calendário", icon: FaCalendarAlt },
  { path: "/automations", label: "Automações", icon: FaRobot },
  { path: "/devices", label: "Dispositivos", icon: FaLaptop },
  { path: "/settings", label: "Configurações", icon: FaCog },
];

const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { devices } = useData();
  const [expanded, setExpanded] = React.useState(false);

  if (
    !isAuthenticated ||
    location.pathname === "/login" ||
    location.pathname === "/register"
  ) {
    return null;
  }

  const onlineDevices = devices.filter((d) => d.connected).length;
  const initials = (user?.name || user?.email || "U")
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const handleLogout = () => {
    setExpanded(false);
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <BootstrapNavbar
      expand="lg"
      expanded={expanded}
      onToggle={setExpanded}
      className="th-navbar sticky-top"
    >
      <Container className="th-navbar-container">
        <BootstrapNavbar.Brand
          as={Link}
          to="/dashboard"
          className="th-navbar-brand d-flex align-items-center gap-2"
          onClick={() => setExpanded(false)}
        >
          <img
            src="/favicon-512.png"
            alt=""
            className="th-brand-logo"
            width={32}
            height={32}
            aria-hidden="true"
          />
          <span>
            <span className="text-gradient">Task</span>
            <span className="th-brand-hub">Hub</span>
          </span>
        </BootstrapNavbar.Brand>

        <div className="d-flex align-items-center gap-2 order-lg-2">
          <span
            className="th-status-pill d-none d-xl-inline-flex"
            title={`${onlineDevices} dispositivo(s) conectado(s)`}
          >
            <span
              className={`th-status-dot ${onlineDevices > 0 ? "online" : "offline"}`}
            />
            {onlineDevices} online
          </span>

          <Button
            variant="outline-secondary"
            size="sm"
            onClick={toggleTheme}
            className="th-icon-btn"
            aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
            title={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
          >
            {isDark ? <FaSun /> : <FaMoon />}
          </Button>

          <Dropdown align="end">
            <Dropdown.Toggle
              variant="outline-secondary"
              size="sm"
              className="th-user-toggle d-flex align-items-center gap-2"
              id="user-menu-dropdown"
            >
              <span className="th-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="th-user-name d-none d-sm-inline">
                {user?.name || user?.email || "Usuário"}
              </span>
            </Dropdown.Toggle>

            <Dropdown.Menu className="th-dropdown-menu">
              <Dropdown.Header>
                <div className="fw-semibold">{user?.name || "Usuário"}</div>
                <small className="text-muted">{user?.email}</small>
              </Dropdown.Header>
              <Dropdown.Divider />
              <Dropdown.Item
                as={Link}
                to="/settings"
                onClick={() => setExpanded(false)}
              >
                <FaCog className="me-2" />
                Configurações
              </Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item onClick={handleLogout} className="text-danger">
                <FaSignOutAlt className="me-2" />
                Sair
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>

          <BootstrapNavbar.Toggle
            aria-controls="th-main-nav"
            aria-label="Abrir menu de navegação"
          />
        </div>

        <BootstrapNavbar.Collapse id="th-main-nav" className="order-lg-1">
          <Nav className="mx-lg-auto gap-1 py-2 py-lg-0">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Nav.Link
                  key={item.path}
                  as={Link}
                  to={item.path}
                  onClick={() => setExpanded(false)}
                  className={`th-nav-link ${active ? "active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="th-nav-icon" aria-hidden="true" />
                  <span>{item.label}</span>
                </Nav.Link>
              );
            })}
          </Nav>
        </BootstrapNavbar.Collapse>
      </Container>
    </BootstrapNavbar>
  );
};

export default Navbar;
