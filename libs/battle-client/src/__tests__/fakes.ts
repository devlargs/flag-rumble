import { COUNTRIES } from '@flag-rumble/flag-data';
import { battleReducer, createRoom, toSnapshot, type BattleEvent, type Room, type RoomSnapshot } from '@flag-rumble/game-core';
import type { ApiResult, BattleApi } from '../api';
import type { ChannelStatus, ChannelTransport } from '../channel';
import type { Clock } from '../clock';
import type { Timers } from '../ports';

/** Manual fake timers. */
export function fakeTimers(start = 1_000_000) {
  let now = start;
  let id = 0;
  const timeouts = new Map<number, { at: number; cb: () => void }>();
  const intervals = new Map<number, { every: number; next: number; cb: () => void }>();
  const timers: Timers = {
    now: () => now,
    setTimeout: (cb, ms) => {
      timeouts.set(++id, { at: now + ms, cb });
      return id;
    },
    clearTimeout: (h) => void timeouts.delete(h as number),
    setInterval: (cb, ms) => {
      intervals.set(++id, { every: ms, next: now + ms, cb });
      return id;
    },
    clearInterval: (h) => void intervals.delete(h as number),
    random: () => 0,
  };
  return {
    timers,
    pendingTimeouts: () => timeouts.size,
    async advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...timeouts.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        const iv = [...intervals.values()].filter((i) => i.next <= end).sort((a, b) => a.next - b.next)[0];
        if (!due && !iv) break;
        if (due && (!iv || due[1].at <= iv.next)) {
          now = Math.max(now, due[1].at);
          timeouts.delete(due[0]);
          due[1].cb();
        } else if (iv) {
          now = Math.max(now, iv.next);
          iv.next += iv.every;
          iv.cb();
        }
        await flush();
      }
      now = end;
      await flush();
    },
  };
}

export const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

/** An in-memory server running the real reducer, behind the `BattleApi` shape. */
export function fakeServer(timers: Timers) {
  let room: Room | null = null;
  const calls: string[] = [];
  const subscribers = new Set<(s: RoomSnapshot) => void>();
  const okReply = <T>(data: T): ApiResult<T> => ({ ok: true, data });
  const snap = () => toSnapshot(room as Room, timers.now());
  const role = (uid: string) => (room?.seats.host.userId === uid ? 'host' : room?.seats.guest?.userId === uid ? 'guest' : null);
  const broadcast = () => subscribers.forEach((cb) => cb(snap()));
  const step = (e: BattleEvent): ApiResult<{ snapshot: RoomSnapshot; role: 'host' | 'guest' | null }> => {
    const r = battleReducer(room as Room, e);
    if (!r.ok) return { ok: false, code: r.error, status: 409 };
    if (r.room !== room) {
      room = { ...r.room, version: (room as Room).version + 1 };
      broadcast();
    }
    return okReply({ snapshot: snap(), role: role(me) });
  };
  let me = 'host-uid';
  const api = {
    createRoom: async (nickname: string) => {
      calls.push('create');
      room = createRoom({ id: 'room-1', code: 'ABC234', host: { userId: me, nickname, kind: 'guest' }, now: timers.now() });
      return okReply({ snapshot: snap(), role: 'host' as const, code: 'ABC234', shareUrl: 'https://x/join/ABC234' });
    },
    joinRoom: async (_code: string, nickname: string) => {
      calls.push('join');
      if (!room) return { ok: false as const, code: 'NOT_FOUND', status: 404 };
      return step({ type: 'JOIN', userId: me, nickname, kind: 'guest', now: timers.now() });
    },
    getRoom: async () => {
      calls.push('get');
      return room ? okReply({ snapshot: snap(), role: role(me), serverNow: timers.now() }) : { ok: false as const, code: 'NOT_FOUND', status: 404 };
    },
    setSettings: async (_id: string, settings: { region: never; difficulty: never }) =>
      step({ type: 'SET_SETTINGS', role: role(me) ?? 'guest', settings, now: timers.now() }),
    start: async () => {
      calls.push('start');
      return step({ type: 'START', role: role(me) ?? 'guest', seed: 5, countries: COUNTRIES, now: timers.now() });
    },
    answer: async (_id: string, questionIndex: number, code: string, clientElapsedMs: number) => {
      calls.push(`answer:${clientElapsedMs}`);
      const r = step({ type: 'ANSWER', role: role(me) ?? 'guest', questionIndex, code, clientElapsedMs, now: timers.now() });
      return r.ok ? okReply({ ...r.data, accepted: true }) : r;
    },
    tick: async () => {
      calls.push('tick');
      return step({ type: 'TICK', now: timers.now() });
    },
    rematch: async () => step({ type: 'REQUEST_REMATCH', role: role(me) ?? 'guest', seed: 9, countries: COUNTRIES, now: timers.now() }),
    leave: async () => {
      calls.push('leave');
      return step({ type: 'LEAVE', role: role(me) ?? 'guest', now: timers.now() });
    },
    sync: async () => okReply({ serverNow: timers.now(), nonce: 'n' }),
    syncEcho: async () => okReply({ serverNow: timers.now(), rttMs: 0 }),
  } as unknown as BattleApi;
  const transport: ChannelTransport = {
    subscribe(_roomId, onSnapshot, onStatus: (s: ChannelStatus) => void) {
      subscribers.add(onSnapshot);
      onStatus('live');
      return () => subscribers.delete(onSnapshot);
    },
  };
  const clock: Clock = { serverNow: () => timers.now(), offsetMs: 0, sync: async () => undefined };
  return {
    api,
    transport,
    clock,
    calls,
    room: () => room as Room,
    actAs: (uid: string) => (me = uid),
    serverEvent: (e: BattleEvent) => step(e),
  };
}
