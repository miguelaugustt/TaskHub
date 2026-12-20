import React from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiArrowRight, FiMoon, FiSun } from "react-icons/fi";
import BrandMark from "../../components/Brand/BrandMark";
import { useTheme } from "../../context/ThemeContext";
import { isSupabaseConfigured, localMode, switchAccountMode } from "../../services/supabase";
import "./auth.css";

const slides = [
  [
    "Seu dia, em perspectiva.",
    "Organize tarefas, acompanhe prazos e automatize sua rotina em um só lugar.",
  ],
  [
    "Uma semana de cada vez.",
    "Veja seus prazos no calendário e escolha o que merece sua atenção hoje.",
  ],
  [
    "Menos tarefas repetitivas.",
    "Programe suas automações no Windows e acompanhe os dispositivos conectados.",
  ],
];

function Landscape() {
  const [index, setIndex] = React.useState(0);
  const move = (delta: number) =>
    setIndex((i) => (i + slides.length + delta) % slides.length);
  return (
    <aside
      className="landscape"
      aria-label="Recursos do TaskHub"
      data-slide={index}
    >
      <div className="sky" />
      <svg
        className="flight"
        viewBox="0 0 800 520"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-10 368C122 364 277 285 232 229C188 174 122 299 247 318C342 334 444 257 490 213"
          stroke="white"
          strokeOpacity=".8"
          strokeWidth="2.5"
          strokeDasharray="7 10"
          strokeLinecap="round"
        />
        <g className="plane" key={index}>
          <path d="M414 165L621 91L497 202Z" fill="white" />
          <path d="M495 201L621 91L494 257Z" fill="#839aeb" />
          <path d="M494 257L539 235L621 91Z" fill="#4157bd" />
          <path d="M504 210L621 91L573 267Z" fill="#edf2ff" />
          <path d="M414 165L621 91L472 189Z" fill="#fafcff" />
        </g>
      </svg>
      <div className="caption">
        <div aria-live="polite" aria-atomic="true">
          <h2>{slides[index][0]}</h2>
          <p>{slides[index][1]}</p>
        </div>
        <div className="slide-controls">
          <div className="slide-indicators" aria-hidden="true">
            {slides.map(([title], i) => (
              <span key={title} className={i === index ? "current" : ""} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Dica anterior"
          >
            <FiArrowLeft />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Próxima dica"
          >
            <FiArrowRight />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default function AuthLayout({
  register = false,
  error,
  children,
}: React.PropsWithChildren<{ register?: boolean; error: string | null }>) {
  const { isDark, toggleTheme } = useTheme();
  return (
    <div className={register ? "access signup" : "access signin"}>
      <section className="access-pane">
        <header>
          <div className="cv-brand-lockup">
            <BrandMark />
            <span className="cv-brand-name">TaskHub</span>
          </div>
          <button
            className="theme-choice"
            type="button"
            aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
            onClick={toggleTheme}
          >
            {isDark ? <FiSun /> : <FiMoon />}
          </button>
        </header>
        <div className="access-form">
          <h1>{register ? "Crie sua conta" : "Boas-vindas de volta!"}</h1>
          <p>
            {localMode
              ? "Conta local offline. Os dados ficam só neste aparelho e não sincronizam com a nuvem."
              : register
              ? "Preencha seus dados para começar."
              : "Entre na sua conta para continuar."}
          </p>
          {error && (
            <div className="access-error" role="alert">
              {error}
            </div>
          )}
          {children}
          <div className="access-switch">
            {register ? (
              <>
                Já tem uma conta? <Link to="/login">Entrar</Link>
              </>
            ) : (
              <>
                Ainda não tem uma conta? <Link to="/register">Criar conta</Link>
              </>
            )}
          </div>
          {isSupabaseConfigured && (
            <div className="text-center mt-2">
              <button type="button" className="th-btn th-btn-ghost" onClick={switchAccountMode}>
                {localMode ? "Usar conta na nuvem" : "Usar conta local offline"}
              </button>
            </div>
          )}
        </div>
        <footer>© {new Date().getFullYear()} TaskHub</footer>
      </section>
      <Landscape />
    </div>
  );
}
