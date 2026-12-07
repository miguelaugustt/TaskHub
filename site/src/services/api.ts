/**
 * Persistência local de sessão.
 *
 * Usado apenas no modo local (quando o Supabase não está configurado) e como
 * limpeza defensiva ao encerrar a sessão. Credenciais nunca são gravadas aqui:
 * apenas o token de sessão e os dados públicos do usuário.
 */

export const STORAGE_KEYS = {
  AUTH_TOKEN: "taskhub_authToken",
  REFRESH_TOKEN: "taskhub_refreshToken",
  USER: "taskhub_user",
} as const;

export function getStoredToken(): string | null {
  return (
    sessionStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) ||
    localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
  );
}

export function clearAuthStorage(): void {
  localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
  sessionStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  sessionStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  sessionStorage.removeItem(STORAGE_KEYS.USER);
}
