import type { Difficulty, Region } from '@flag-rumble/flag-data';
import type { RoomSnapshot, SeatRole } from '@flag-rumble/game-core';

export type ApiErrorCode = string;
export type ApiResult<T> = { readonly ok: true; readonly data: T } | { readonly ok: false; readonly code: ApiErrorCode; readonly status: number };

export interface RoomReply {
  readonly snapshot: RoomSnapshot;
  readonly role: SeatRole | null;
}
export interface CreateReply extends RoomReply {
  readonly code: string;
  readonly shareUrl: string;
}
export interface Stats {
  readonly played: number;
  readonly wins: number;
  readonly losses: number;
  readonly ties: number;
}
export interface HistoryRow {
  readonly opponentNickname: string;
  readonly opponentKind: 'guest' | 'account';
  readonly myScore: number;
  readonly opponentScore: number;
  readonly result: 'win' | 'loss' | 'tie';
  readonly reason: 'completed' | 'forfeit';
  readonly region: string;
  readonly difficulty: string;
  readonly endedAt: string;
}
export type MeReply =
  | { readonly kind: 'guest'; readonly emailConfirmed: false; readonly pendingEmail?: string | null; readonly nickname: string | null }
  | {
      readonly kind: 'account';
      readonly email: string | null;
      readonly emailConfirmed: boolean;
      readonly nickname: string | null;
      readonly stats: Stats;
      readonly history: readonly HistoryRow[];
    };

export interface ApiOptions {
  readonly functionsUrl: string;
  readonly anonKey: string;
  getToken(): Promise<string | null>;
  readonly fetch?: typeof fetch;
}

/** Typed wrappers for every route in contracts/battle-api.md. Network failures → `OFFLINE`. */
export function createApi(opts: ApiOptions) {
  const doFetch = opts.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function call<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
    let res: Response;
    try {
      const token = await opts.getToken();
      res = await doFetch(`${opts.functionsUrl}${path}`, {
        method,
        headers: {
          apikey: opts.anonKey,
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      return { ok: false, code: 'OFFLINE', status: 0 };
    }
    if (res.status === 204) return { ok: true, data: null as T };
    const json = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
    if (!res.ok) {
      const code = json?.error?.code ?? (res.status >= 500 ? 'OFFLINE' : 'UNKNOWN');
      return { ok: false, code, status: res.status };
    }
    return { ok: true, data: json as T };
  }

  return {
    createRoom: (nickname: string) => call<CreateReply>('POST', '/rooms', { nickname }),
    joinRoom: (code: string, nickname: string) => call<RoomReply>('POST', '/rooms/join', { code, nickname }),
    getRoom: (roomId: string) => call<RoomReply & { serverNow: number }>('GET', `/rooms/${roomId}`),
    setSettings: (roomId: string, settings: { region: Region; difficulty: Difficulty }) =>
      call<RoomReply>('POST', `/rooms/${roomId}/settings`, settings),
    start: (roomId: string) => call<RoomReply>('POST', `/rooms/${roomId}/start`),
    answer: (roomId: string, questionIndex: number, code: string, clientElapsedMs: number) =>
      call<RoomReply & { accepted: boolean }>('POST', `/rooms/${roomId}/answer`, { questionIndex, code, clientElapsedMs }),
    tick: (roomId: string, version: number) => call<RoomReply>('POST', `/rooms/${roomId}/tick`, { version }),
    rematch: (roomId: string) => call<RoomReply>('POST', `/rooms/${roomId}/rematch`),
    leave: (roomId: string) => call<{ snapshot: RoomSnapshot | null; role: SeatRole | null }>('POST', `/rooms/${roomId}/leave`),
    sync: () => call<{ serverNow: number; nonce: string }>('GET', '/sync'),
    syncEcho: (nonce: string, roomId?: string) => call<{ serverNow: number; rttMs: number }>('POST', '/sync/echo', { nonce, roomId }),
    me: () => call<MeReply>('GET', '/me'),
    setNickname: (nickname: string) => call<{ nickname: string }>('PUT', '/me/nickname', { nickname }),
    signup: (input: { email: string; password: string; nickname: string; over13: boolean }) =>
      call<{ needsConfirmation: boolean }>('POST', '/account/signup', input),
    passwordReset: (email: string) => call<{ ok: true }>('POST', '/account/password-reset', { email }),
    deleteMe: (password: string) => call<null>('DELETE', '/me', { password }),
  };
}

export type BattleApi = ReturnType<typeof createApi>;
