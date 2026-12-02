import { COUNTRIES, type RoomSnapshot } from '../_shared/game-core.js';
import { FakeBroadcaster } from './broadcast.ts';
import { route } from './handlers.ts';
import type { Reply } from './http.ts';
import type { AccountUser, Accounts, Caller, ConvertResult, Deps, HistoryInput, HistoryRow, Stats } from './ports.ts';
import { MemoryRepo } from './repo.memory.ts';

export class FakeAccounts implements Accounts {
  readonly users = new Map<string, AccountUser & { password?: string }>();
  readonly nicknames = new Map<string, string>();
  readonly results: HistoryInput[] = [];
  readonly resetsSent: string[] = [];
  readonly resetRedirects: string[] = [];
  readonly deleted: string[] = [];

  addGuest(uid: string) {
    this.users.set(uid, { id: uid, email: null, isAnonymous: true, emailConfirmed: false });
  }
  addAccount(uid: string, email: string, password: string, confirmed = true) {
    this.users.set(uid, { id: uid, email, isAnonymous: !confirmed, emailConfirmed: confirmed, password });
  }
  async getUser(uid: string) {
    return this.users.get(uid) ?? null;
  }
  async convertGuest(caller: Caller, email: string, password: string): Promise<ConvertResult> {
    if ([...this.users.values()].some((u) => u.email === email)) return 'EMAIL_TAKEN';
    const u = this.users.get(caller.uid);
    if (!u) throw new Error('no user');
    this.users.set(caller.uid, { ...u, email, password });
    return 'ok';
  }
  async sendPasswordReset(email: string, redirectTo: string) {
    this.resetsSent.push(email);
    this.resetRedirects.push(redirectTo);
  }
  async isConfirmedAccountEmail(email: string) {
    return [...this.users.values()].some((u) => u.email === email && u.emailConfirmed);
  }
  async checkPassword(email: string, password: string) {
    return [...this.users.values()].some((u) => u.email === email && u.password === password);
  }
  async deleteUser(uid: string) {
    this.users.delete(uid);
    this.deleted.push(uid);
  }
  async getNickname(uid: string) {
    return this.nicknames.get(uid) ?? null;
  }
  async setNickname(uid: string, nickname: string) {
    this.nicknames.set(uid, nickname);
  }
  async getStats(uid: string): Promise<Stats> {
    const mine = this.results.filter((r) => r.userId === uid);
    const count = (k: string) => mine.filter((r) => r.result === k).length;
    return { played: mine.length, wins: count('win'), losses: count('loss'), ties: count('tie') };
  }
  async getHistory(uid: string): Promise<HistoryRow[]> {
    return this.results
      .filter((r) => r.userId === uid)
      .map((r) => ({ ...r, endedAt: '2026-01-01T00:00:00Z' }))
      .map(({ userId: _u, ...rest }) => rest);
  }
  async recordResult(input: HistoryInput) {
    this.results.push(input);
  }
}

export function makeWorld() {
  let clock = 1_000_000;
  let seed = 1;
  let id = 0;
  const repo = new MemoryRepo();
  const broadcaster = new FakeBroadcaster();
  const accounts = new FakeAccounts();
  const deps: Deps = {
    repo,
    broadcaster,
    accounts,
    countries: COUNTRIES,
    now: () => clock,
    randomSeed: () => seed++,
    randomId: () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`,
    webOrigin: 'https://flagrumble.test',
    sweepSecret: 'sweep-secret',
    nonceSecret: 'nonce-secret',
  };
  const callers = new Map<string, Caller>();
  const caller = (uid: string, isAnonymous = true): Caller => {
    const c = { uid, isAnonymous, email: null, token: `token-${uid}` };
    callers.set(uid, c);
    if (!accounts.users.has(uid)) accounts.addGuest(uid);
    return c;
  };
  const call = (who: Caller | null, method: string, path: string, body: unknown = null, headers: Record<string, string> = {}): Promise<Reply> =>
    route(deps, { method, path, body, header: (n) => headers[n] ?? null }, who);
  return {
    deps,
    repo,
    broadcaster,
    accounts,
    caller,
    call,
    advance: (ms: number) => (clock += ms),
    now: () => clock,
  };
}

export type World = ReturnType<typeof makeWorld>;

export function snap(reply: Reply): RoomSnapshot {
  return (reply.body as { snapshot: RoomSnapshot }).snapshot;
}

export function errorCode(reply: Reply): string | undefined {
  return (reply.body as { error?: { code: string } } | null)?.error?.code;
}

/** Host creates, guest joins; returns the room id and callers. */
export async function joinedRoom(w: World, guestAnonymous = true) {
  const host = w.caller('host-uid');
  const guest = w.caller('guest-uid', guestAnonymous);
  const created = await w.call(host, 'POST', '/rooms', { nickname: 'Ana' });
  const roomId = snap(created).roomId;
  const code = snap(created).code;
  await w.call(guest, 'POST', '/rooms/join', { code, nickname: 'Mia' });
  return { host, guest, roomId, code };
}

/** Starts the battle and opens question 1. */
export async function playingRoom(w: World, guestAnonymous = true) {
  const r = await joinedRoom(w, guestAnonymous);
  await w.call(r.host, 'POST', `/rooms/${r.roomId}/start`);
  w.advance(3_000);
  await w.call(r.host, 'POST', `/rooms/${r.roomId}/tick`, { version: 0 });
  return r;
}

export async function currentAnswer(w: World, roomId: string): Promise<{ index: number; answer: string; wrong: string; showAt: number }> {
  const room = (await w.repo.loadRoom(roomId))!;
  const q = room.battle!.questions[room.battle!.current]!;
  return { index: q.index, answer: q.answer, wrong: q.choices.find((c) => c !== q.answer)!, showAt: q.showAt! };
}
