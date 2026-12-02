import {
  REGIONS,
  battleReducer,
  createRoom,
  generateRoomCode,
  normalizeRoomCode,
  toSnapshot,
  validateNickname,
  createSeededRng,
  type BattleEvent,
  type BattleSettings,
  type Room,
  type SeatRole,
} from '../_shared/game-core.js';
import { accountRoutes } from './account.ts';
import { fail, HttpError, num, ok, safeEqual, str, type Reply } from './http.ts';
import type { Caller, Deps } from './ports.ts';
import { checkNonce, makeNonce, recordRtt } from './sync.ts';

export interface Req {
  readonly method: string;
  /** Path below the function, e.g. `/rooms/join`. */
  readonly path: string;
  readonly body: unknown;
  header(name: string): string | null;
}

const JOIN_LIMIT_PER_MIN = 10;
const SAVE_ATTEMPTS = 3;
const CODE_ATTEMPTS = 5;
const SWEEP_BATCH = 200;

// ---------- helpers ----------

export function roleOf(room: Room, uid: string): SeatRole | null {
  if (room.seats.host.userId === uid) return 'host';
  if (room.seats.guest?.userId === uid) return 'guest';
  return null;
}

/** Writes history + stats for confirmed accounts when a battle has just finished (T080). */
async function recordFinish(deps: Deps, before: Room, after: Room): Promise<void> {
  const battle = after.battle;
  const result = battle?.result;
  if (!battle || !result || result.reason === 'cancelled') return;
  const justFinished = before.battle?.number !== battle.number || before.battle?.phase !== 'finished';
  if (!justFinished) return;
  const guest = after.seats.guest;
  if (!guest) return;
  for (const role of ['host', 'guest'] as const) {
    const me = after.seats[role];
    const other = role === 'host' ? guest : after.seats.host;
    if (!me) continue;
    const user = await deps.accounts.getUser(me.userId);
    if (!user || user.isAnonymous || !user.emailConfirmed) continue; // FR-001d
    const outcome = result.outcome;
    const res = !outcome ? 'tie' : 'tie' in outcome ? 'tie' : outcome.winner === role ? 'win' : 'loss';
    await deps.accounts.recordResult({
      userId: me.userId,
      opponentNickname: other.nickname,
      opponentKind: other.kind,
      myScore: result.scores[role],
      opponentScore: result.scores[role === 'host' ? 'guest' : 'host'],
      result: res,
      reason: result.reason,
      region: battle.settings.region,
      difficulty: battle.settings.difficulty,
    });
  }
}

/**
 * Side effects after a committed save. The change already succeeded, so none of
 * these may fail the request: history is written first (it can't be recovered
 * later), and the broadcast is best-effort since clients resync via GET /rooms/:id.
 */
async function afterSave(deps: Deps, before: Room, saved: Room): Promise<void> {
  try {
    await recordFinish(deps, before, saved);
  } catch (err) {
    deps.log?.('history write failed', { roomId: saved.id, err: String(err) });
  }
  try {
    await deps.broadcaster.sendSnapshot(saved.id, toSnapshot(saved, deps.now()));
  } catch (err) {
    deps.log?.('broadcast failed', { roomId: saved.id, err: String(err) });
  }
}

/**
 * Load → reduce → compare-and-set save, retried on version conflicts (R1).
 * `makeEvent` may throw `HttpError` (e.g. not a member).
 */
export async function mutate(
  deps: Deps,
  roomId: string,
  makeEvent: (room: Room) => BattleEvent,
): Promise<{ before: Room; room: Room; changed: boolean }> {
  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt++) {
    const room = await deps.repo.loadRoom(roomId);
    if (!room) throw new HttpError('NOT_FOUND');
    const step = battleReducer(room, makeEvent(room));
    if (!step.ok) throw new HttpError(step.error);
    if (step.room === room) return { before: room, room, changed: false };
    const saved = await deps.repo.saveRoom(step.room, room.version);
    if (saved) {
      await afterSave(deps, room, saved);
      return { before: room, room: saved, changed: true };
    }
  }
  throw new HttpError('BUSY');
}

function memberRole(room: Room, caller: Caller): SeatRole {
  const role = roleOf(room, caller.uid);
  if (!role) throw new HttpError('NOT_MEMBER');
  return role;
}

function view(deps: Deps, room: Room, role: SeatRole | null, extra: Record<string, unknown> = {}) {
  return { snapshot: toSnapshot(room, deps.now()), role, ...extra };
}

async function nicknameFor(deps: Deps, caller: Caller, raw: string | null): Promise<string> {
  let candidate = raw ?? '';
  if (candidate.trim() === '' && !caller.isAnonymous) candidate = (await deps.accounts.getNickname(caller.uid)) ?? '';
  const result = validateNickname(candidate);
  if (!result.ok) throw new HttpError('BAD_NICKNAME');
  return result.value;
}

const DIFFICULTIES = ['easy', 'hard'];
function parseSettings(body: unknown): BattleSettings {
  const region = str(body, 'region');
  const difficulty = str(body, 'difficulty');
  const regions: readonly string[] = ['World', ...REGIONS];
  if (!region || !regions.includes(region) || !difficulty || !DIFFICULTIES.includes(difficulty)) {
    throw new HttpError('BAD_SETTINGS');
  }
  return { region, difficulty } as BattleSettings;
}

// ---------- routes ----------

async function createRoomRoute(deps: Deps, caller: Caller, body: unknown): Promise<Reply> {
  const nickname = await nicknameFor(deps, caller, str(body, 'nickname'));
  const now = deps.now();
  const rng = createSeededRng(deps.randomSeed());
  for (let i = 0; i < CODE_ATTEMPTS; i++) {
    const room = createRoom({
      id: deps.randomId(),
      code: generateRoomCode(rng),
      host: { userId: caller.uid, nickname, kind: caller.isAnonymous ? 'guest' : 'account' },
      now,
    });
    if (await deps.repo.insertRoom(room)) {
      return ok(view(deps, room, 'host', { code: room.code, shareUrl: `${deps.webOrigin}/join/${room.code}` }), 201);
    }
  }
  throw new HttpError('BUSY');
}

async function joinRoute(deps: Deps, caller: Caller, body: unknown): Promise<Reply> {
  const now = deps.now();
  const recent = await deps.repo.countRecentAttempts(caller.uid, 'join', now - 60_000);
  if (recent >= JOIN_LIMIT_PER_MIN) throw new HttpError('RATE_LIMITED'); // FR-007
  const code = normalizeRoomCode(str(body, 'code') ?? '');
  const room = code ? await deps.repo.loadRoomByCode(code) : null;
  if (!room) {
    await deps.repo.recordAttempt(caller.uid, 'join', now);
    throw new HttpError('NOT_FOUND');
  }
  const existing = roleOf(room, caller.uid);
  const nickname = existing ? '' : await nicknameFor(deps, caller, str(body, 'nickname'));
  const { room: saved } = await mutate(deps, room.id, () => ({
    type: 'JOIN',
    userId: caller.uid,
    nickname: existing ? 'rejoin' : nickname,
    kind: caller.isAnonymous ? 'guest' : 'account',
    now: deps.now(),
  }));
  return ok(view(deps, saved, roleOf(saved, caller.uid)));
}

async function getRoomRoute(deps: Deps, caller: Caller, roomId: string): Promise<Reply> {
  const room = await deps.repo.loadRoom(roomId);
  if (!room) throw new HttpError('NOT_FOUND');
  const role = memberRole(room, caller);
  return ok(view(deps, room, role, { serverNow: deps.now() }));
}

async function roomAction(deps: Deps, caller: Caller, roomId: string, action: string, body: unknown): Promise<Reply> {
  switch (action) {
    case 'settings': {
      const settings = parseSettings(body);
      const { room } = await mutate(deps, roomId, (r) => ({ type: 'SET_SETTINGS', role: memberRole(r, caller), settings, now: deps.now() }));
      return ok(view(deps, room, roleOf(room, caller.uid)));
    }
    case 'start': {
      const seed = deps.randomSeed();
      const { room } = await mutate(deps, roomId, (r) => ({
        type: 'START',
        role: memberRole(r, caller),
        seed,
        countries: deps.countries,
        now: deps.now(),
      }));
      return ok(view(deps, room, roleOf(room, caller.uid)));
    }
    case 'answer': {
      const questionIndex = num(body, 'questionIndex');
      const code = str(body, 'code');
      const clientElapsedMs = num(body, 'clientElapsedMs');
      if (questionIndex === null || code === null || clientElapsedMs === null) throw new HttpError('BAD_REQUEST');
      let role: SeatRole = 'host';
      const { room } = await mutate(deps, roomId, (r) => {
        role = memberRole(r, caller);
        return { type: 'ANSWER', role, questionIndex, code, clientElapsedMs, now: deps.now() };
      });
      const battle = room.battle;
      const answer = battle?.questions[questionIndex]?.answers[role] ?? null;
      if (battle && answer) {
        await deps.repo.insertAnswer({
          roomId,
          battleNo: battle.number,
          questionIndex,
          role,
          picked: answer.picked,
          clientElapsedMs: answer.clientElapsedMs,
          elapsedUsedMs: answer.elapsedUsedMs,
          points: answer.points,
          receivedAt: answer.receivedAt,
        });
      }
      return ok(view(deps, room, role, { accepted: answer?.picked != null }));
    }
    case 'tick': {
      const { room } = await mutate(deps, roomId, (r) => {
        memberRole(r, caller);
        return { type: 'TICK', now: deps.now() };
      });
      return ok(view(deps, room, roleOf(room, caller.uid)));
    }
    case 'rematch': {
      const seed = deps.randomSeed();
      const { room } = await mutate(deps, roomId, (r) => ({
        type: 'REQUEST_REMATCH',
        role: memberRole(r, caller),
        seed,
        countries: deps.countries,
        now: deps.now(),
      }));
      return ok(view(deps, room, roleOf(room, caller.uid)));
    }
    case 'leave': {
      const current = await deps.repo.loadRoom(roomId);
      const role = current ? roleOf(current, caller.uid) : null;
      if (!current || !role) return ok({ snapshot: null, role: null }); // idempotent
      const { room } = await mutate(deps, roomId, () => ({ type: 'LEAVE', role, now: deps.now() }));
      return ok(view(deps, room, role));
    }
    default:
      throw new HttpError('NOT_FOUND');
  }
}

/** Makes `caller` leave every open room (used before deleting an account). */
export async function leaveAllRooms(deps: Deps, uid: string): Promise<void> {
  for (const roomId of await deps.repo.roomIdsForUser(uid)) {
    try {
      await mutate(deps, roomId, (r) => {
        const role = roleOf(r, uid);
        if (!role) throw new HttpError('NOT_MEMBER');
        return { type: 'LEAVE', role, now: deps.now() };
      });
    } catch (err) {
      if (!(err instanceof HttpError)) throw err;
    }
  }
}

async function sweepRoute(deps: Deps, req: Req): Promise<Reply> {
  const secret = req.header('x-sweep-secret') ?? '';
  if (!safeEqual(secret, deps.sweepSecret)) return fail('FORBIDDEN');
  const ids = await deps.repo.dueRoomIds(deps.now(), SWEEP_BATCH);
  let processed = 0;
  for (const id of ids) {
    try {
      const { changed } = await mutate(deps, id, () => ({ type: 'SWEEP', now: deps.now() }));
      if (changed) processed++;
    } catch (err) {
      deps.log?.('sweep failed', { id, err: String(err) });
    }
  }
  return ok({ processed });
}

async function syncEchoRoute(deps: Deps, caller: Caller, body: unknown): Promise<Reply> {
  const now = deps.now();
  const issuedAt = await checkNonce(deps.nonceSecret, str(body, 'nonce') ?? '', now);
  if (issuedAt === null) throw new HttpError('BAD_NONCE');
  const rttMs = now - issuedAt;
  const median = recordRtt(caller.uid, rttMs);
  const roomId = str(body, 'roomId');
  if (roomId) {
    try {
      await mutate(deps, roomId, (r) => ({ type: 'SET_RTT', role: memberRole(r, caller), rttMs: median }));
    } catch (err) {
      if (!(err instanceof HttpError)) throw err;
    }
  }
  return ok({ serverNow: deps.now(), rttMs });
}

/** Routes every request (contracts/battle-api.md). `caller` is null when the JWT is missing/invalid. */
export async function route(deps: Deps, req: Req, caller: Caller | null): Promise<Reply> {
  try {
    const parts = req.path.split('/').filter(Boolean);
    const key = `${req.method} /${parts.join('/')}`;

    if (key === 'POST /sweep') return await sweepRoute(deps, req);
    if (!caller) return fail('UNAUTHORIZED');

    if (key === 'GET /sync') return ok({ serverNow: deps.now(), nonce: await makeNonce(deps.nonceSecret, deps.now()) });
    if (key === 'POST /sync/echo') return await syncEchoRoute(deps, caller, req.body);
    if (key === 'POST /rooms') return await createRoomRoute(deps, caller, req.body);
    if (key === 'POST /rooms/join') return await joinRoute(deps, caller, req.body);
    if (parts[0] === 'rooms' && parts.length === 2 && req.method === 'GET') {
      return await getRoomRoute(deps, caller, parts[1] as string);
    }
    if (parts[0] === 'rooms' && parts.length === 3 && req.method === 'POST') {
      return await roomAction(deps, caller, parts[1] as string, parts[2] as string, req.body);
    }
    const account = await accountRoutes(deps, req, caller, key);
    if (account) return account;
    return fail('NOT_FOUND');
  } catch (err) {
    if (err instanceof HttpError) return fail(err.code);
    throw err;
  }
}
