import { validateNickname } from '../_shared/game-core.js';
import { leaveAllRooms, type Req } from './handlers.ts';
import { HttpError, isRecord, noContent, ok, str, type Reply } from './http.ts';
import type { Caller, Deps } from './ports.ts';

const DELETE_LIMIT_PER_10_MIN = 5;
const HISTORY_LIMIT = 50;
const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireAccount(caller: Caller): void {
  if (caller.isAnonymous) throw new HttpError('NOT_ACCOUNT');
}

/** POST /account/signup (FR-001b/c, R19): converts the caller's guest session in place. */
async function signup(deps: Deps, caller: Caller, body: unknown): Promise<Reply> {
  // FR-001c: the 13+ confirmation is required and never stored.
  if (!isRecord(body) || body['over13'] !== true) throw new HttpError('AGE_NOT_CONFIRMED');
  if (!caller.isAnonymous) throw new HttpError('NOT_GUEST');
  const email = (str(body, 'email') ?? '').trim();
  const password = str(body, 'password') ?? '';
  const nickname = validateNickname(str(body, 'nickname') ?? '');
  if (!nickname.ok) throw new HttpError('BAD_NICKNAME');
  if (!EMAIL.test(email)) throw new HttpError('BAD_EMAIL');
  if (password.length < MIN_PASSWORD) throw new HttpError('WEAK_PASSWORD');
  const result = await deps.accounts.convertGuest(caller, email, password, `${deps.webOrigin}/account/confirmed`);
  if (result !== 'ok') throw new HttpError(result);
  await deps.accounts.setNickname(caller.uid, nickname.value);
  return ok({ needsConfirmation: true }, 201);
}

/** POST /account/password-reset (R20): always 200, mails only confirmed accounts. The link opens /account/reset. */
async function passwordReset(deps: Deps, body: unknown): Promise<Reply> {
  const email = (str(body, 'email') ?? '').trim();
  if (EMAIL.test(email) && (await deps.accounts.isConfirmedAccountEmail(email))) {
    await deps.accounts.sendPasswordReset(email, `${deps.webOrigin}/account/reset`);
  }
  return ok({ ok: true });
}

/** GET /me: the caller's own account view. Email is shown only to its owner. */
async function me(deps: Deps, caller: Caller): Promise<Reply> {
  const user = await deps.accounts.getUser(caller.uid);
  if (!user) throw new HttpError('UNAUTHORIZED');
  if (user.isAnonymous) {
    return ok({ kind: 'guest', emailConfirmed: false, pendingEmail: caller.email ?? null, nickname: await deps.accounts.getNickname(caller.uid) });
  }
  const [nickname, stats, history] = await Promise.all([
    deps.accounts.getNickname(caller.uid),
    deps.accounts.getStats(caller.uid),
    deps.accounts.getHistory(caller.uid, HISTORY_LIMIT),
  ]);
  return ok({ kind: 'account', email: user.email, emailConfirmed: user.emailConfirmed, nickname, stats, history });
}

async function setNickname(deps: Deps, caller: Caller, body: unknown): Promise<Reply> {
  requireAccount(caller);
  const nickname = validateNickname(str(body, 'nickname') ?? '');
  if (!nickname.ok) throw new HttpError('BAD_NICKNAME');
  await deps.accounts.setNickname(caller.uid, nickname.value);
  return ok({ nickname: nickname.value });
}

/** DELETE /me (FR-040, R18): password re-check, leave rooms, delete (cascades). */
async function deleteMe(deps: Deps, caller: Caller, body: unknown): Promise<Reply> {
  requireAccount(caller);
  const now = deps.now();
  const recent = await deps.repo.countRecentAttempts(caller.uid, 'delete', now - 10 * 60_000);
  if (recent >= DELETE_LIMIT_PER_10_MIN) throw new HttpError('RATE_LIMITED');
  const user = await deps.accounts.getUser(caller.uid);
  const email = user?.email ?? null; // from the auth record, never the body
  const password = str(body, 'password') ?? '';
  if (!email || !(await deps.accounts.checkPassword(email, password))) {
    await deps.repo.recordAttempt(caller.uid, 'delete', now);
    throw new HttpError('WRONG_PASSWORD');
  }
  await leaveAllRooms(deps, caller.uid);
  await deps.accounts.deleteUser(caller.uid);
  return noContent();
}

export async function accountRoutes(deps: Deps, req: Req, caller: Caller, key: string): Promise<Reply | null> {
  switch (key) {
    case 'POST /account/signup':
      return signup(deps, caller, req.body);
    case 'POST /account/password-reset':
      return passwordReset(deps, req.body);
    case 'GET /me':
      return me(deps, caller);
    case 'PUT /me/nickname':
      return setNickname(deps, caller, req.body);
    case 'DELETE /me':
      return deleteMe(deps, caller, req.body);
    default:
      return null;
  }
}
