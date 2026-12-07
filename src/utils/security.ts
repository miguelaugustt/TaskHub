/**
 * Utilitários de segurança, validação e sanitização do TaskHub.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SHELL_META_RE = /[&|;><^%!`$(){}[\]"']/;
const ALLOWED_SCRIPT_EXTENSIONS = [".bat", ".cmd", ".ps1", ".sh"];

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function stripControlChars(value: string, preserveNewlines: boolean): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (preserveNewlines && (code === 0x0a || code === 0x0d || code === 0x09)) {
      out += value[i];
      continue;
    }
    if (code <= 0x1f || code === 0x7f) continue;
    out += value[i];
  }
  return out;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: "danger" | "warning" | "info" | "success";
  isValid: boolean;
  issues: string[];
}

export function sanitizeText(value: string, maxLength = 500): string {
  return stripControlChars(value, false).trim().slice(0, maxLength);
}

export function sanitizeMultilineText(value: string, maxLength = 2000): string {
  return stripControlChars(value, true).trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return normalized.length <= 254 && EMAIL_RE.test(normalized);
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const issues: string[] = [];
  if (password.length < 8) issues.push("Mínimo de 8 caracteres");
  if (!/[a-z]/.test(password)) issues.push("Pelo menos 1 letra minúscula");
  if (!/[A-Z]/.test(password)) issues.push("Pelo menos 1 letra maiúscula");
  if (!/\d/.test(password)) issues.push("Pelo menos 1 número");

  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password) || password.length >= 12) score++;

  const clamped = Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
  const meta: Record<
    0 | 1 | 2 | 3 | 4,
    { label: string; color: PasswordStrength["color"] }
  > = {
    0: { label: "Muito fraca", color: "danger" },
    1: { label: "Fraca", color: "danger" },
    2: { label: "Razoável", color: "warning" },
    3: { label: "Forte", color: "info" },
    4: { label: "Muito forte", color: "success" },
  };

  return {
    score: clamped,
    label: meta[clamped].label,
    color: meta[clamped].color,
    isValid:
      password.length >= 8 && /[a-zA-Z]/.test(password) && /\d/.test(password),
    issues,
  };
}

export function safeJsonParse<T>(
  raw: string | null,
  validator?: (value: unknown) => value is T,
): T | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

export function generateSalt(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const PBKDF2_PREFIX = "pbkdf2-sha256";
const PBKDF2_ITERATIONS = 600_000;
const PBKDF2_MIN_ITERATIONS = 10_000;
const PBKDF2_MAX_ITERATIONS = 1_000_000;

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

async function derivePasswordHash(
  password: string,
  salt: string,
  iterations: number,
): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return toHex(bits);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Deriva a senha com PBKDF2-HMAC-SHA256 (600k iterações, recomendação OWASP)
 * e retorna o hash no formato `pbkdf2-sha256$<iterações>$<hex>`.
 */
export async function hashPassword(
  password: string,
  salt: string,
): Promise<string> {
  const hash = await derivePasswordHash(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_ITERATIONS}$${hash}`;
}

/**
 * Verifica a senha contra um hash armazenado, com comparação em tempo
 * constante. Aceita hashes antigos (SHA-256 simples) para migração suave.
 */
export async function verifyPassword(
  password: string,
  salt: string,
  storedHash: string,
): Promise<boolean> {
  if (!storedHash) return false;

  if (storedHash.startsWith(`${PBKDF2_PREFIX}$`)) {
    const [prefix, iterationsRaw, expected] = storedHash.split("$");
    if (prefix !== PBKDF2_PREFIX || !expected) return false;
    const iterations = Number(iterationsRaw);
    if (
      !Number.isInteger(iterations) ||
      iterations < PBKDF2_MIN_ITERATIONS ||
      iterations > PBKDF2_MAX_ITERATIONS
    ) {
      return false;
    }
    const derived = await derivePasswordHash(password, salt, iterations);
    return constantTimeEqual(derived, expected.toLowerCase());
  }

  // Compatibilidade com hashes SHA-256 antigos (hexadecimal de 64 caracteres).
  if (!/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const legacyDigest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${salt}:${password}`),
  );
  return constantTimeEqual(toHex(legacyDigest), storedHash.toLowerCase());
}


export function generateSessionToken(userId: string, ttlHours = 24): string {
  const randomBytes = new Uint8Array(24);
  crypto.getRandomValues(randomBytes);
  const nonce = Array.from(randomBytes, (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const payload = {
    sub: userId,
    iat: Date.now(),
    exp: Date.now() + ttlHours * 3600 * 1000,
    nonce,
  };
  return `th.${btoa(JSON.stringify(payload))}`;
}

export function isTokenValid(token: string | null): boolean {
  if (!token || typeof token !== "string" || token.length < 10) return false;

  // Local TaskHub token format: th.<base64>
  if (token.startsWith("th.")) {
    try {
      const payload = JSON.parse(atob(token.slice(3))) as {
        sub?: string;
        exp?: number;
      };
      return (
        typeof payload.sub === "string" &&
        typeof payload.exp === "number" &&
        payload.exp > Date.now()
      );
    } catch {
      return false;
    }
  }

  // Standard JWT format: header.payload.signature
  const parts = token.split(".");
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(
        base64.length + ((4 - (base64.length % 4)) % 4),
        "=",
      );
      const payload = JSON.parse(atob(padded)) as { exp?: number };
      if (typeof payload.exp === "number") {
        return payload.exp * 1000 > Date.now();
      }
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Mitiga Open Redirect (CWE-601): aceita apenas rotas internas simples iniciadas por '/'.
 */
export function safeInternalPath(
  path: string | undefined | null,
  fallback = "/dashboard",
): string {
  if (!path || typeof path !== "string") return fallback;
  const trimmed = path.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    hasControlChars(trimmed) ||
    trimmed.toLowerCase().includes("javascript:") ||
    trimmed.toLowerCase().includes("data:")
  ) {
    return fallback;
  }
  return trimmed;
}

export function validateAutomationPath(filePath: string): {
  valid: boolean;
  error?: string;
} {
  const cleaned = sanitizeText(filePath, 260);
  if (!cleaned) {
    return { valid: false, error: "Informe o caminho do script de automação." };
  }
  if (cleaned.startsWith("\\\\") || cleaned.startsWith("//")) {
    return {
      valid: false,
      error: "Caminhos de rede (UNC) não são permitidos por segurança.",
    };
  }
  if (cleaned.includes("..")) {
    return {
      valid: false,
      error: "Sequências de travessia de diretório (..) não são permitidas.",
    };
  }
  if (SHELL_META_RE.test(cleaned)) {
    return {
      valid: false,
      error: "O caminho contém caracteres de shell não permitidos.",
    };
  }
  const lower = cleaned.toLowerCase();
  const hasAllowedExt = ALLOWED_SCRIPT_EXTENSIONS.some((ext) =>
    lower.endsWith(ext),
  );
  if (!hasAllowedExt) {
    return {
      valid: false,
      error: `Extensão inválida. Permitidas: ${ALLOWED_SCRIPT_EXTENSIONS.join(", ")}.`,
    };
  }
  return { valid: true };
}

export function generateId(prefix = "id"): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
