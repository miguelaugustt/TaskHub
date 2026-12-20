import React from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { User } from "../types";
import { clearAuthStorage, getStoredToken, STORAGE_KEYS } from "../services/api";
import { forgetAccount } from "../services/syncCache";
import { sessionKey, supabase } from "../services/supabase";
import {
  evaluatePasswordStrength,
  generateId,
  generateSalt,
  generateSessionToken,
  hashPassword,
  isTokenValid,
  isValidEmail,
  safeJsonParse,
  sanitizeText,
  verifyPassword,
} from "../utils/security";

interface StoredLocalAccount {
  id: string;
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface RegisterResult {
  emailConfirmationRequired: boolean;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isCloudMode: boolean;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<RegisterResult>;
  logout: () => void;
  updateProfile: (name: string) => void;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const ACCOUNTS_KEY = "taskhub_accounts_v2";
const LOGIN_ATTEMPTS_KEY = "taskhub_login_attempts";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined,
);

function isValidUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as User).id === "string" &&
    typeof (value as User).email === "string" &&
    typeof (value as User).name === "string"
  );
}

function isAccountArray(v: unknown): v is StoredLocalAccount[] {
  return Array.isArray(v);
}

function getAccounts(): StoredLocalAccount[] {
  const parsed = safeJsonParse<StoredLocalAccount[]>(
    localStorage.getItem(ACCOUNTS_KEY),
    isAccountArray,
  );
  return parsed ?? [];
}

function saveAccounts(accounts: StoredLocalAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    throw new Error("Não foi possível salvar a conta neste aparelho. Confira o espaço disponível.");
  }
}

function persistSession(user: User, token: string, rememberMe: boolean): void {
  clearAuthStorage();
  const targetStorage = rememberMe ? localStorage : sessionStorage;
  targetStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  targetStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
}

function mapSupabaseUser(account: SupabaseUser): User {
  const metadata = (account.user_metadata ?? {}) as { name?: unknown };
  const rawName = typeof metadata.name === "string" ? metadata.name : "";
  const fallbackName = account.email?.split("@")[0] || "Usuário";
  return {
    id: account.id,
    email: account.email ?? "",
    name: sanitizeText(rawName || fallbackName, 80) || "Usuário",
    createdAt: account.created_at || new Date().toISOString(),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    if (supabase) {
      let active = true;
      // A renovação da sessão pode falhar sem rede. Só uma sessão ainda
      // presente no armazenamento do SDK pode abrir a réplica desta conta.
      const restore = (account?: SupabaseUser, retryable = false) => {
        if (!active) return;
        const saved = !account && retryable
          ? safeJsonParse<{ user?: SupabaseUser; refresh_token?: string }>(
              localStorage.getItem(sessionKey),
            )
          : null;
        const profile = account ?? (saved?.refresh_token ? saved.user : undefined);
        setUser(profile?.id ? mapSupabaseUser(profile) : null);
        setIsLoading(false);
      };
      if (!navigator.onLine) restore(undefined, true);

      void supabase.auth
        .getSession()
        .then(({ data, error }) => {
          restore(data.session?.user, !navigator.onLine || error?.name === "AuthRetryableFetchError");
        })
        .catch(() => restore(undefined, true));

      const { data: listener } = supabase.auth.onAuthStateChange(
        (event, session) => {
          if (session || event === "SIGNED_OUT") restore(session?.user);
        },
      );

      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    const token = getStoredToken();
    const rawUser =
      sessionStorage.getItem(STORAGE_KEYS.USER) ||
      localStorage.getItem(STORAGE_KEYS.USER);
    const parsedUser = safeJsonParse<User>(rawUser, isValidUser);

    if (token && isTokenValid(token) && parsedUser) {
      setUser(parsedUser);
    } else {
      clearAuthStorage();
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  const login = React.useCallback(
    async (rawEmail: string, password: string, rememberMe = true) => {
      const email = rawEmail.trim().toLowerCase();
      if (!isValidEmail(email)) {
        throw new Error("Informe um e-mail válido.");
      }
      if (!password) {
        throw new Error("Informe sua senha.");
      }

      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          const message = (error.message || "").toLowerCase();
          if (message.includes("email not confirmed")) {
            throw new Error("Confirme seu e-mail antes de entrar.");
          }
          if (
            message.includes("invalid login credentials") ||
            message.includes("invalid credentials")
          ) {
            throw new Error("E-mail ou senha incorretos.");
          }
          if (
            message.includes("too many requests") ||
            message.includes("rate limit")
          ) {
            throw new Error("Muitas tentativas. Aguarde alguns minutos.");
          }
          throw new Error("Não foi possível entrar. Tente novamente.");
        }

        if (data.user) {
          setUser(mapSupabaseUser(data.user));
        }
        return;
      }

      // Proteção contra força bruta local (modo offline)
      const attemptInfo = safeJsonParse<{ count: number; lockedUntil: number }>(
        sessionStorage.getItem(LOGIN_ATTEMPTS_KEY),
      );
      if (attemptInfo && attemptInfo.lockedUntil > Date.now()) {
        const secs = Math.ceil((attemptInfo.lockedUntil - Date.now()) / 1000);
        throw new Error(
          `Muitas tentativas inválidas. Aguarde ${secs}s para tentar novamente.`,
        );
      }

      const accounts = getAccounts();
      const existing = accounts.find((a) => a.email === email);

      if (existing) {
        const valid = await verifyPassword(
          password,
          existing.salt,
          existing.passwordHash,
        );

        if (!valid) {
          // Se o bloqueio anterior já expirou, recomeça a contagem.
          const expiredLockout =
            Boolean(attemptInfo?.lockedUntil) &&
            attemptInfo!.lockedUntil <= Date.now();
          const nextCount = (expiredLockout ? 0 : attemptInfo?.count ?? 0) + 1;
          const lockedUntil =
            nextCount >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
          sessionStorage.setItem(
            LOGIN_ATTEMPTS_KEY,
            JSON.stringify({ count: nextCount, lockedUntil }),
          );
          throw new Error("E-mail ou senha incorretos.");
        }

        sessionStorage.removeItem(LOGIN_ATTEMPTS_KEY);

        // Migra hashes legados (SHA-256) para PBKDF2 no primeiro login válido.
        if (!existing.passwordHash.startsWith("pbkdf2-sha256$")) {
          const upgradedHash = await hashPassword(password, existing.salt);
          saveAccounts(
            accounts.map((a) =>
              a.id === existing.id ? { ...a, passwordHash: upgradedHash } : a,
            ),
          );
        }

        const loggedUser: User = {
          id: existing.id,
          email: existing.email,
          name: existing.name,
          createdAt: existing.createdAt,
        };
        const token = generateSessionToken(
          loggedUser.id,
          rememberMe ? 168 : 12,
        );
        persistSession(loggedUser, token, rememberMe);
        setUser(loggedUser);
        return;
      }

      throw new Error("E-mail ou senha incorretos.");
    },
    [],
  );

  const register = React.useCallback(
    async (
      rawName: string,
      rawEmail: string,
      password: string,
    ): Promise<RegisterResult> => {
      const name = sanitizeText(rawName, 80);
      const email = rawEmail.trim().toLowerCase();

      if (name.length < 2) {
        throw new Error("O nome deve ter pelo menos 2 caracteres.");
      }
      if (!isValidEmail(email)) {
        throw new Error("Informe um e-mail válido.");
      }
      const strength = evaluatePasswordStrength(password);
      if (!strength.isValid) {
        throw new Error(
          "A senha precisa ter no mínimo 8 caracteres, letras e números.",
        );
      }

      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });

        if (error) {
          const message = (error.message || "").toLowerCase();
          if (
            message.includes("already registered") ||
            message.includes("already exists")
          ) {
            throw new Error(
              "Já existe uma conta cadastrada com este e-mail.",
            );
          }
          if (message.includes("password")) {
            throw new Error(
              "Senha inválida. Use no mínimo 8 caracteres com letras e números.",
            );
          }
          if (
            message.includes("too many requests") ||
            message.includes("rate limit")
          ) {
            throw new Error("Muitas tentativas. Aguarde alguns minutos.");
          }
          throw new Error("Não foi possível criar a conta. Tente novamente.");
        }

        if (data.session?.user) {
          setUser(mapSupabaseUser(data.session.user));
          return { emailConfirmationRequired: false };
        }

        return { emailConfirmationRequired: true };
      }

      const accounts = getAccounts();
      if (accounts.some((a) => a.email === email)) {
        throw new Error("Já existe uma conta cadastrada com este e-mail.");
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(password, salt);
      const newAccount: StoredLocalAccount = {
        id: generateId("usr"),
        email,
        name,
        salt,
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      saveAccounts([...accounts, newAccount]);

      const newUser: User = {
        id: newAccount.id,
        email: newAccount.email,
        name: newAccount.name,
        createdAt: newAccount.createdAt,
      };
      const token = generateSessionToken(newUser.id, 168);
      persistSession(newUser, token, true);
      setUser(newUser);
      return { emailConfirmationRequired: false };
    },
    [],
  );

  const logout = React.useCallback(() => {
    if (supabase) {
      if (!navigator.onLine) {
        localStorage.removeItem(sessionKey);
        window.location.replace("/login");
        return;
      }
      void supabase.auth.signOut({ scope: "local" });
    }
    clearAuthStorage();
    setUser(null);
  }, []);

  const updateProfile = React.useCallback(
    (rawName: string) => {
      if (!user) return;
      const name = sanitizeText(rawName, 80);
      if (name.length < 2) {
        throw new Error("O nome deve ter pelo menos 2 caracteres.");
      }

      const updatedUser: User = { ...user, name };
      if (supabase) {
        void supabase.auth.updateUser({ data: { name } });
        void supabase
          .from("profiles")
          .update({ name })
          .eq("id", user.id)
          .then(({ error }) => {
            if (error) {
              console.error("Não foi possível atualizar o perfil:", error);
            }
          });
        setUser(updatedUser);
        return;
      }

      const accounts = getAccounts();
      saveAccounts(
        accounts.map((a) => (a.id === user.id ? { ...a, name } : a)),
      );

      if (localStorage.getItem(STORAGE_KEYS.USER)) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
      }
      if (sessionStorage.getItem(STORAGE_KEYS.USER)) {
        sessionStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
      }
      setUser(updatedUser);
    },
    [user],
  );

  const changePassword = React.useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) throw new Error("Usuário não autenticado.");
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.isValid) {
        throw new Error(
          "A nova senha deve ter no mínimo 8 caracteres, letras e números.",
        );
      }

      if (supabase) {
        if (!user.email) {
          throw new Error("E-mail da conta não disponível.");
        }
        const { error: reauthError } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });
        if (reauthError) {
          throw new Error("A senha atual está incorreta.");
        }
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (error) {
          throw new Error("Não foi possível atualizar a senha.");
        }
        return;
      }

      const accounts = getAccounts();
      const currentAccount = accounts.find((a) => a.id === user.id);
      if (!currentAccount) {
        throw new Error("Conta local não encontrada.");
      }

      const validCurrent = await verifyPassword(
        currentPassword,
        currentAccount.salt,
        currentAccount.passwordHash,
      );
      if (!validCurrent) {
        throw new Error("A senha atual está incorreta.");
      }

      const newSalt = generateSalt();
      const newHash = await hashPassword(newPassword, newSalt);
      saveAccounts(
        accounts.map((a) =>
          a.id === user.id ? { ...a, salt: newSalt, passwordHash: newHash } : a,
        ),
      );
    },
    [user],
  );

  const deleteAccount = React.useCallback(async () => {
    if (!user) return;

    if (supabase) {
      const { error } = await supabase.rpc("delete_account");
      if (error) {
        throw new Error(
          "Não foi possível excluir a conta. Verifique a configuração do banco.",
        );
      }
      await forgetAccount(user.id).catch(()=>undefined);
      localStorage.removeItem(`taskhub_data_v2_${user.id}`);
      await supabase.auth.signOut();
      setUser(null);
      return;
    }

    const accounts = getAccounts().filter((a) => a.id !== user.id);
    saveAccounts(accounts);
    localStorage.removeItem(`taskhub_data_v2_${user.id}`);
    clearAuthStorage();
    setUser(null);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        isCloudMode: Boolean(supabase),
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return ctx;
}
