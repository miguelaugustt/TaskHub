import React from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  ProgressBar,
  Row,
} from "react-bootstrap";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useTheme } from "../../context/ThemeContext";
import { evaluatePasswordStrength, safeInternalPath } from "../../utils/security";

const RegisterPage: React.FC = () => {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { register, isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();
  const { isDark, toggleTheme } = useTheme();

  // Redirecionar para dashboard após registro (mesma lógica do Login)
  const redirectTarget = safeInternalPath(
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname,
    "/dashboard",
  );

  const strength = React.useMemo(
    () => evaluatePasswordStrength(password),
    [password],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register(name, email, password);
      if (result.emailConfirmationRequired) {
        showToast(
          "Conta criada! Confirme seu e-mail para entrar.",
          "info",
          "Verifique sua caixa de entrada",
        );
        navigate("/login", { replace: true });
        return;
      }
      showToast("Conta criada com sucesso!", "success", "Bem-vindo ao TaskHub");
      // Navegar direto para o dashboard - o AuthSync vai sincronizar
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro ao criar a conta.",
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
                    Crie sua conta segura para começar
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
                  <Form.Group className="mb-3" controlId="registerName">
                    <Form.Label>Nome completo</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="João Silva"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={80}
                      autoComplete="name"
                      required
                      autoFocus
                    />
                  </Form.Group>

                  <Form.Group className="mb-3" controlId="registerEmail">
                    <Form.Label>E-mail</Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-3" controlId="registerPassword">
                    <Form.Label>Senha</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type={showPassword ? "text" : "password"}
                        placeholder="Mínimo 8 caracteres, letras e números"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="new-password"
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
                    {password.length > 0 && (
                      <div className="mt-2">
                        <ProgressBar
                          now={strength.score * 25}
                          variant={strength.color}
                          style={{ height: "6px" }}
                        />
                        <small
                          className={`text-${strength.color} d-block mt-1`}
                        >
                          Força da senha: {strength.label}
                        </small>
                      </div>
                    )}
                  </Form.Group>

                  <Form.Group
                    className="mb-4"
                    controlId="registerConfirmPassword"
                  >
                    <Form.Label>Confirmar senha</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Repita sua senha"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                      <Button
                        type="button"
                        variant="outline-secondary"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? "Ocultar confirmação"
                            : "Mostrar confirmação"
                        }
                      >
                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                      </Button>
                    </InputGroup>
                  </Form.Group>

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-100 mb-3"
                    size="lg"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Criando conta..." : "Criar conta"}
                  </Button>
                </Form>

                <div className="text-center mt-3">
                  <Link to="/login" className="text-decoration-none">
                    Já tem uma conta?{" "}
                    <strong className="text-primary">Entrar</strong>
                  </Link>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default RegisterPage;
