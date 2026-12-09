import { format, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Converte strings 'YYYY-MM-DD' como data LOCAL (meia-noite local) evitando o deslocamento
 * de fuso horário causado por `new Date('YYYY-MM-DD')` (que interpreta como UTC).
 */
export function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]) - 1;
    const day = Number(isoDateOnly[3]);
    const local = new Date(year, month, day);
    return isValid(local) ? local : null;
  }

  const parsed = new Date(dateStr);
  return isValid(parsed) ? parsed : null;
}

export function formatLocalDate(
  dateStr?: string | null,
  pattern = "dd/MM/yyyy",
): string {
  const date = parseLocalDate(dateStr);
  if (!date) return "-";
  return format(date, pattern, { locale: ptBR });
}

export function toInputDateString(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function isDateOverdue(dateStr?: string | null): boolean {
  const date = parseLocalDate(dateStr);
  if (!date) return false;
  return date.getTime() < Date.now();
}

/**
 * Verifica se uma tarefa está atrasada considerando data e hora de vencimento.
 * Par a tarefa sem dueTime, usa apenas a data (meia-noite).
 */
export function isTaskOverdue(
  dateStr?: string | null,
  timeStr?: string | null,
): boolean {
  const date = parseLocalDate(dateStr);
  if (!date) return false;

  // Se tem hora de vencimento, combina data e hora
  if (timeStr) {
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
    if (timeMatch) {
      const hours = Number(timeMatch[1]);
      const minutes = Number(timeMatch[2]);
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        date.setHours(hours, minutes, 0, 0);
      }
    }
  }
  // Se não tem dueTime, o parseLocalDate já definiu para meia-noite

  return date.getTime() < Date.now();
}

export function formatRelativeTime(dateStr?: string | null): string {
  const date = parseLocalDate(dateStr);
  if (!date) return "Nunca";

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "Agora mesmo";

  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 60) return `${diffMins} min atrás`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} h atrás`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} dia(s) atrás`;
}

export function getTimeOfDayGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}
