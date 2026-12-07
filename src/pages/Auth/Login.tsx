import React from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  Row,
} from "react-bootstrap";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useTheme } from "../../context/ThemeContext";
import { safeInternalPath } from "../../utils/security";

const LoginPage: React.FC = () => {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();
  const { isDark, toggleTheme } = useTheme();

  const redirectTarget = safeInternalPath(
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname,
    "/dashboard",
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      await login(email, password, rememberMe);
      showToast(
        "Sessão iniciada com sucesso!",
        "success",
        "Bem-vindo ao TaskHub",
      );
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ocorreu um erro ao fazer login.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="th-auth-page">
      <div className="th-auth-topbar">
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={toggleTheme}
          aria-label="Alternar tema"
        >
          {isDark ? "☀️ Claro" : "🌙 Escuro"}
        </Button>
      </div>

      <Container className="py-4">
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={7} lg={5}>
            <Card className="th-auth-card">
              <Card.Body className="p-4 p-md-5">
                <div className="text-center mb-4">
                  <div className="th-auth-logo mx-auto mb-3" aria-hidden="true">
                    <img src="/favicon-512.png" alt="" />
                  </div>
                  <h1 className="fw-bold mb-1 fs-2">
                    <span className="text-gradient">Task</span>
                    <span>Hub</span>
                  </h1>
                  <p className="text-muted mb-0">
                    Entre na sua conta para gerenciar tarefas e automações
                  </p>
                </div>

                {error && (
                  <Alert
                    variant="danger"
                    dismissible
                    onClose={() => setError(null)}
                    className="mb-3"
                  >
                    {error}
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3" controlId="loginEmail">
                    <Form.Label>E-mail</Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                      autoFocus
                    />
                  </Form.Group>

                  <Form.Group className="mb-3" controlId="loginPassword">
                    <Form.Label>Senha</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                      />
                      <Button
                        type="button"
                        variant="outline-secondary"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Ocultar senha" : "Mostrar senha"
                        }
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </Button>
                    </InputGroup>
                  </Form.Group>

                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <Form.Check
                      type="checkbox"
                      id="rememberMe"
                      label="Lembrar-me"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <Link
                      to="/register"
                      className="small text-decoration-none fw-medium"
                    >
                      Criar conta
                    </Link>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-100"
                    size="lg"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Entrando..." : "Entrar"}
                  </Button>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default LoginPage;
