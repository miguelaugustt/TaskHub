import React, { Suspense } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import ErrorBoundary from "./components/Common/ErrorBoundary";
import Navbar from "./components/Layout/Navbar";
import NativeBridge from "./components/Layout/NativeBridge";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";

// Rotas carregadas sob demanda: mantém o bundle inicial leve.
const AutomationsPage = React.lazy(() => import("./pages/Automations/Automations"));
const LoginPage = React.lazy(() => import("./pages/Auth/Login"));
const RegisterPage = React.lazy(() => import("./pages/Auth/Register"));
const CalendarPage = React.lazy(() => import("./pages/Calendar/Calendar"));
const DashboardPage = React.lazy(() => import("./pages/Dashboard/Dashboard"));
const DevicesPage = React.lazy(() => import("./pages/Devices/Devices"));
const SettingsPage = React.lazy(() => import("./pages/Settings/Settings"));
const TasksPage = React.lazy(() => import("./pages/Tasks/Tasks"));

const RouteFallback: React.FC = () => (
  <div className="d-flex justify-content-center align-items-center py-5">
    <div className="spinner spinner-lg" aria-label="Carregando página" />
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner spinner-lg" aria-label="Carregando" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner spinner-lg" aria-label="Carregando" />
      </div>
    );
  }

  // Não redirecionar automaticamente de /register - deixar o RegisterPage navegar
  // Isso evita race condition onde o componente é desmontado antes de navegar
  if (isAuthenticated && location.pathname !== "/register") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

function AuthSync() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  React.useEffect(() => {
    // After initial loading, if user is authenticated and we're on a public route,
    // navigate to dashboard
    if (!isLoading && isAuthenticated && (location.pathname === "/login" || location.pathname === "/register" || location.pathname === "/")) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, isLoading, location.pathname, navigate]);

  return null;
}

function AppContent() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const isAuthScreen = location.pathname === "/login" || location.pathname === "/register";
  const showShellNav = isAuthenticated && !isAuthScreen;

  return (
    <div className={`cv-shell ${showShellNav ? "has-nav" : ""}`}>
      <NativeBridge />
      <AuthSync />
      <Navbar />
      <div className="cv-shell-body">
        <main className={isAuthScreen ? "" : "cv-main"}>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tasks"
              element={
                <ProtectedRoute>
                  <TasksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/calendar"
              element={
                <ProtectedRoute>
                  <CalendarPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/automations"
              element={
                <ProtectedRoute>
                  <AutomationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/devices"
              element={
                <ProtectedRoute>
                  <DevicesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route
              path="*"
              element={
                <div className="empty-state py-5">
                  <div className="empty-state-icon">🧭</div>
                  <h2 className="empty-state-title">Página não encontrada</h2>
                  <p className="empty-state-text mb-4">
                    A página que você está procurando não existe ou foi movida.
                  </p>
                  <Link
                    to={isAuthenticated ? "/dashboard" : "/login"}
                    className="btn btn-primary"
                  >
                    {isAuthenticated ? "Voltar ao Dashboard" : "Ir para Login"}
                  </Link>
                </div>
              }
            />
            </Routes>
          </Suspense>
        </main>

        {!isAuthScreen && (
          <footer className="cv-footer mt-auto">
            <small>
              &copy; {new Date().getFullYear()} TaskHub · Produtividade calorosa e automações locais
            </small>
          </footer>
        )}
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <DataProvider>
              <AppContent />
            </DataProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
