import React from "react";
import AuthLayout from "./AuthLayout";
import {
  FiEye,
  FiEyeOff,
  FiMail,
  FiLock,
  FiArrowRight,
  FiUser,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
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
    <AuthLayout register error={error}>
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="reg-name" className="d-block fw-semibold small mb-1">
            Nome
          </label>
          <Input
            id="reg-name"
            name="reg-name"
            leftIcon={<FiUser size={18} />}
            type="text"
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            required
            fullWidth
          />
        </div>

        <div className="mb-3">
          <label htmlFor="reg-email" className="d-block fw-semibold small mb-1">
            E-mail
          </label>
          <Input
            id="reg-email"
            name="reg-email"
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
          <label htmlFor="reg-pass" className="d-block fw-semibold small mb-1">
            Senha
          </label>
          <Input
            id="reg-pass"
            name="reg-pass"
            leftIcon={<FiLock size={18} />}
            type={showPassword ? "text" : "password"}
            placeholder="Crie uma senha"
            helperText="Use 8 ou mais caracteres, com letras e números."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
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
          {password.length > 0 && (
            <div className="mt-2">
              <span className="strength-label" aria-live="polite">
                Força da senha · {strength.label}
              </span>
              <Progress
                value={strength.score * 25}
                max={100}
                label={`Força da senha: ${strength.label}`}
                variant={
                  strength.color as
                    "success" | "warning" | "danger" | "info" | "default"
                }
              />
            </div>
          )}
        </div>

        <div className="mb-4">
          <label
            htmlFor="reg-confirm"
            className="d-block fw-semibold small mb-1"
          >
            Confirmar senha
          </label>
          <Input
            id="reg-confirm"
            name="reg-confirm"
            leftIcon={<FiLock size={18} />}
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
                className="th-icon-btn"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "Ocultar confirmação"
                    : "Mostrar confirmação"
                }
              >
                {showConfirmPassword ? (
                  <FiEyeOff size={18} />
                ) : (
                  <FiEye size={18} />
                )}
              </button>
            }
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={isSubmitting}
          rightIcon={<FiArrowRight size={19} />}
          fullWidth
        >
          {isSubmitting ? "Criando conta…" : "Criar conta"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
