import React from "react";
import AuthLayout from "./AuthLayout";
import { FiEye, FiEyeOff, FiMail, FiLock, FiArrowRight } from "react-icons/fi";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { safeInternalPath } from "../../utils/security";
import { Button } from "../../components/Native/Button";
import { Input } from "../../components/Native/Input";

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
      showToast("Que bom ter você de volta.", "success", "TaskHub");
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não conseguimos validar seus dados agora. Confira e tente de novo.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout error={error}>
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label
            htmlFor="login-email"
            className="d-block fw-semibold small mb-1"
          >
            E-mail
          </label>
          <Input
            id="login-email"
            name="login-email"
            leftIcon={<FiMail size={18} />}
            spellCheck={false}
            type="email"
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            fullWidth
          />
        </div>

        <div className="mb-3">
          <label
            htmlFor="login-password"
            className="d-block fw-semibold small mb-1"
          >
            Senha
          </label>
          <Input
            id="login-password"
            name="login-password"
            leftIcon={<FiLock size={18} />}
            type={showPassword ? "text" : "password"}
            placeholder="Digite sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            fullWidth
            rightIcon={
              <button
                type="button"
                className="th-icon-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            }
          />
        </div>

        <div className="d-flex justify-content-between align-items-center mb-4">
          <label className="d-flex align-items-center gap-2 cursor-pointer mb-0 small">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            Manter conectado
          </label>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={isSubmitting}
          rightIcon={<FiArrowRight size={19} />}
          fullWidth
        >
          {isSubmitting ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
