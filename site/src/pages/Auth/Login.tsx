import React from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useTheme } from "../../context/ThemeContext";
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
    <div className="cv-auth-shell animate-fade-in-down">
      {/* Coluna editorial (Desktop) */}
      <aside className="cv-auth-editorial" aria-hidden="true">
        <div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
            <span className="cv-brand-mark">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 1-2-2V4Z" />
                <path d="m9 11.5 2 2 4-4" />
              </svg>
            </span>
            <span className="cv-brand-name">TaskHub</span>
          </div>
        </div>

        <div style={{ maxWidth: "440px" }}>
          <svg width="88" height="88" viewBox="0 0 88 88" fill="none" style={{ marginBottom: "22px" }}>
            <path d="M18 16c18-8 44-5 55 11 11 16 7 42-10 51-17 9-43 5-53-11-10-16-10-43 8-51Z" fill="var(--cv-primary-soft)" />
            <rect x="24" y="20" width="38" height="48" rx="8" fill="var(--cv-surface)" stroke="var(--cv-primary)" strokeWidth="2" />
            <path d="M33 34h20M33 43h14M33 52h18" stroke="var(--cv-ink-muted)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="56" cy="56" r="10" fill="var(--cv-accent)" />
            <path d="m52.5 56 2.3 2.3 4.2-4.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <h2 className="cv-display" style={{ fontSize: "2.1rem", marginBottom: "14px" }}>
            Um caderno calmo para os seus dias e rotinas no computador.
          </h2>
          <p style={{ color: "var(--cv-ink-muted)", fontSize: "1rem", margin: 0 }}>
            Organize prazos, visualize sua agenda, acompanhe dispositivos conectados e dispare scripts locais com clareza.
          </p>
        </div>

        <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", color: "var(--cv-ink-muted)", fontSize: "0.85rem" }}>
          <span>• Sem ruído visual</span>
          <span>• Tarefas e Kanban</span>
          <span>• Automações locais seguras</span>
        </div>
      </aside>

      {/* Coluna de formulário */}
      <div className="cv-auth-form-pane">
        <div className="cv-auth-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "22px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span className="cv-brand-mark" style={{ width: "36px", height: "36px" }} aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 1-2-2V4Z" />
                  <path d="m9 11.5 2 2 4-4" />
                </svg>
              </span>
              <span className="cv-brand-name">TaskHub</span>
            </div>
            <button
              type="button"
              className="th-btn th-btn-ghost"
              style={{ minHeight: "36px", padding: "0 10px", fontSize: "0.85rem" }}
              onClick={toggleTheme}
              aria-label="Alternar tema"
            >
              {isDark ? "☀️ Claro" : "🌙 Escuro"}
            </button>
          </div>

          <h1 className="cv-display" style={{ fontSize: "1.65rem", margin: "0 0 6px" }}>
            Abrir seu caderno
          </h1>
          <p style={{ color: "var(--cv-ink-muted)", fontSize: "0.9375rem", margin: "0 0 22px" }}>
            Entre para continuar de onde parou.
          </p>

          {error && (
            <div
              role="alert"
              style={{
                background: "var(--cv-danger-soft)",
                border: "1px solid var(--cv-danger)",
                borderRadius: "var(--r-sm)",
                color: "var(--cv-danger-ink)",
                padding: "10px 12px",
                fontSize: "0.875rem",
                marginBottom: "16px",
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="login-email" className="d-block fw-semibold small mb-1">
                E-mail
              </label>
              <Input
                id="login-email"
                type="email"
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                autoFocus
                fullWidth
              />
            </div>

            <div className="mb-3">
              <label htmlFor="login-password" className="d-block fw-semibold small mb-1">
                Senha
              </label>
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                fullWidth
                rightIcon={
                  <button
                    type="button"
                    className="th-icon-btn th-input-icon-right"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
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
                Lembrar neste aparelho
              </label>
              <Link
                to="/register"
                style={{ color: "var(--cv-primary)", fontWeight: 600, fontSize: "0.875rem", textDecoration: "none" }}
              >
                Criar conta
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              fullWidth
            >
              {isSubmitting ? "Abrindo..." : "Entrar"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
