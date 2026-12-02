export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'ROOM_CLOSED'
  | 'ROOM_FULL'
  | 'RATE_LIMITED'
  | 'AGE_NOT_CONFIRMED'
  | 'WRONG_PASSWORD'
  | 'WEAK_PASSWORD'
  | 'EMAIL_TAKEN'
  | 'BAD_EMAIL'
  | 'BAD_NICKNAME'
  | 'BAD_REQUEST'
  | 'NOT_HOST'
  | 'NEEDS_GUEST'
  | 'WRONG_PHASE'
  | 'ALREADY_ANSWERED'
  | 'QUESTION_CLOSED'
  | 'BAD_CHOICE'
  | 'BAD_SETTINGS'
  | 'NOT_MEMBER'
  | 'NOT_ACCOUNT'
  | 'NOT_GUEST'
  | 'BAD_NONCE'
  | 'FORBIDDEN'
  | 'BUSY'
  | 'NOT_ALLOWED';

const STATUS: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  ROOM_CLOSED: 410,
  ROOM_FULL: 409,
  RATE_LIMITED: 429,
  AGE_NOT_CONFIRMED: 422,
  WRONG_PASSWORD: 403,
  WEAK_PASSWORD: 422,
  EMAIL_TAKEN: 409,
  BAD_EMAIL: 422,
  BAD_NICKNAME: 422,
  BAD_REQUEST: 400,
  NOT_HOST: 403,
  NEEDS_GUEST: 409,
  WRONG_PHASE: 409,
  ALREADY_ANSWERED: 409,
  QUESTION_CLOSED: 409,
  BAD_CHOICE: 422,
  BAD_SETTINGS: 422,
  NOT_MEMBER: 403,
  NOT_ACCOUNT: 403,
  NOT_GUEST: 409,
  BAD_NONCE: 422,
  FORBIDDEN: 403,
  BUSY: 503,
  NOT_ALLOWED: 405,
};

export interface Reply {
  readonly status: number;
  readonly body: unknown;
}

export const ok = (body: unknown, status = 200): Reply => ({ status, body });
export const fail = (code: ErrorCode): Reply => ({ status: STATUS[code], body: { error: { code } } });
export const noContent = (): Reply => ({ status: 204, body: null });

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function str(body: unknown, key: string): string | null {
  if (!isRecord(body)) return null;
  const v = body[key];
  return typeof v === 'string' ? v : null;
}

export function num(body: unknown, key: string): number | null {
  if (!isRecord(body)) return null;
  const v = body[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Thrown inside handlers to stop with an error reply. */
export class HttpError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

/** Constant-time string comparison for secrets. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function corsHeaders(origin: string | null): Record<string, string> {
  return {
    'access-control-allow-origin': origin ?? '*',
    'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
    'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
    vary: 'origin',
  };
}
