import React from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useTheme } from "../../context/ThemeContext";
import { evaluatePasswordStrength } from "../../utils/security";
import { Button } from "../../components/Native/Button";
import { Input } from "../../components/Native/Input";
import { Progress } from "../../components/Native/Progress";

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
  const { register } = useAuth();
  const { showToast } = useToast();
  const { isDark, toggleTheme } = useTheme();

  const strength = React.useMemo(
    () => evaluatePasswordStrength(password),
    [password],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("As duas senhas precisam ficar iguais antes de continuar.");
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
      showToast("Seu espaço está pronto.", "success", "Bem-vindo ao TaskHub");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não conseguimos criar sua conta agora. Confira os dados e tente de novo.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="cv-auth-shell animate-fade-in-down">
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
          <h2 className="cv-display" style={{ fontSize: "2.05rem", marginBottom: "14px" }}>
            Comece com o essencial. O resto cresce no seu ritmo.
          </h2>
          <p style={{ color: "var(--cv-ink-muted)", fontSize: "1rem", margin: 0 }}>
            Suas tarefas ficam protegidas localmente com criptografia PBKDF2 ou sincronizadas com segurança na sua conta.
          </p>
        </div>

        <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", color: "var(--cv-ink-muted)", fontSize: "0.85rem" }}>
          <span>• Claro e escuro pensados para descanso visual</span>
          <span>• Backup JSON a qualquer hora</span>
        </div>
      </aside>

      <div className="cv-auth-form-pane">
        <div className="cv-auth-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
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

          <h1 className="cv-display" style={{ fontSize: "1.6rem", margin: "0 0 6px" }}>
            Criar seu espaço
          </h1>
          <p style={{ color: "var(--cv-ink-muted)", fontSize: "0.9375rem", margin: "0 0 20px" }}>
            Leva menos de um minuto.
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
              <label htmlFor="reg-name" className="d-block fw-semibold small mb-1">
                Como prefere ser chamado?
              </label>
              <Input
                id="reg-name"
                type="text"
                placeholder="Ex.: Clara Mendes"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                autoComplete="name"
                required
                autoFocus
                fullWidth
              />
            </div>

            <div className="mb-3">
              <label htmlFor="reg-email" className="d-block fw-semibold small mb-1">
                E-mail
              </label>
              <Input
                id="reg-email"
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
              <label htmlFor="reg-pass" className="d-block fw-semibold small mb-1">
                Senha
              </label>
              <Input
                id="reg-pass"
                type={showPassword ? "text" : "password"}
                placeholder="Mínimo 8 caracteres, letras e números"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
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
              {password.length > 0 && (
                <div className="mt-2">
                  <Progress
                    value={strength.score * 25}
                    max={100}
                    showLabel
                    label={`Força da senha: ${strength.label}`}
                    variant={strength.color as "success" | "warning" | "danger" | "info" | "default"}
                  />
                </div>
              )}
            </div>

            <div className="mb-4">
              <label htmlFor="reg-confirm" className="d-block fw-semibold small mb-1">
                Confirmar senha
              </label>
              <Input
                id="reg-confirm"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Repita sua senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
                fullWidth
                rightIcon={
                  <button
                    type="button"
                    className="th-icon-btn th-input-icon-right"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? "Ocultar confirmação" : "Mostrar confirmação"}
                  >
                    {showConfirmPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                  </button>
                }
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              fullWidth
            >
              {isSubmitting ? "Preparando espaço..." : "Criar conta"}
            </Button>
          </form>

          <div className="text-center mt-3">
            <Link to="/login" style={{ color: "var(--cv-ink-muted)", textDecoration: "none", fontSize: "0.875rem" }}>
              Já tem conta? <strong style={{ color: "var(--cv-primary)" }}>Entrar</strong>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
