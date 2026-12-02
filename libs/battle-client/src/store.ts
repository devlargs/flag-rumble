import type { Difficulty, Region } from '@flag-rumble/flag-data';
import { MAX_LATENCY_ALLOWANCE_MS, type RoomSnapshot, type SeatRole } from '@flag-rumble/game-core';
import type { BattleApi, RoomReply } from './api';
import { createSnapshotGate, type ChannelStatus, type ChannelTransport } from './channel';
import type { Clock } from './clock';
import { realTimers, type Lifecycle, type Timers } from './ports';

export const HEARTBEAT_MS = 5_000;
export const TICK_JITTER_MS = 250;
/** Re-fetch when no snapshot has arrived for this long while playing (friend away checks). */
export const STALE_AFTER_MS = 10_000;

export type StoreStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface BattleState {
  readonly status: StoreStatus;
  readonly roomId: string | null;
  readonly snapshot: RoomSnapshot | null;
  readonly myRole: SeatRole | null;
  readonly shareUrl: string | null;
  /** Last error code from the server (`ROOM_FULL`, `OFFLINE`, ...). Cleared by the next success. */
  readonly error: string | null;
  readonly channel: ChannelStatus | 'none';
  /** My pick for the current question, shown as "Your pick" until the reveal. */
  readonly myPick: { readonly questionIndex: number; readonly code: string } | null;
  /** `false` when the last answer arrived too late (FR-018a). */
  readonly lastAnswerAccepted: boolean | null;
}

export interface StoreDeps {
  readonly api: BattleApi;
  readonly clock: Clock;
  readonly transport: ChannelTransport;
  readonly lifecycle?: Lifecycle;
  /** `touch_seat` RPC. */
  heartbeat(roomId: string): Promise<void>;
  readonly timers?: Timers;
}

const INITIAL: BattleState = {
  status: 'idle',
  roomId: null,
  snapshot: null,
  myRole: null,
  shareUrl: null,
  error: null,
  channel: 'none',
  myPick: null,
  lastAnswerAccepted: null,
};

/** When this client should ask the server to move on (R2). `null` = nothing scheduled. */
export function clientDeadline(s: RoomSnapshot, myRole: SeatRole | null): number | null {
  const b = s.battle;
  if (s.status !== 'playing' || !b) return null;
  const friend = myRole ? s.seats[myRole === 'host' ? 'guest' : 'host'] : null;
  const awayCheck = friend?.connection === 'away' ? s.serverNow + STALE_AFTER_MS : null;
  let phase: number | null = null;
  if (b.phase === 'countdown') phase = b.countdownEndsAt;
  else if (b.phase === 'question' && b.question) phase = b.question.closesAt + MAX_LATENCY_ALLOWANCE_MS;
  else if (b.phase === 'reveal') phase = b.revealEndsAt;
  if (phase === null) return awayCheck;
  return awayCheck === null ? phase : Math.min(phase, awayCheck);
}

/** "You" for my own seat, the nickname otherwise (handles duplicate nicknames). */
export function seatLabel(s: RoomSnapshot, myRole: SeatRole | null, role: SeatRole, you = 'You'): string {
  if (role === myRole) return you;
  return s.seats[role]?.nickname ?? '';
}

export function friendRole(myRole: SeatRole | null): SeatRole | null {
  return myRole === null ? null : myRole === 'host' ? 'guest' : 'host';
}

/** Observable battle store shared by web and mobile (no React here). */
export function createBattleStore(deps: StoreDeps) {
  const timers = deps.timers ?? realTimers;
  const gate = createSnapshotGate();
  const listeners = new Set<() => void>();
  let state: BattleState = INITIAL;
  let unsubscribeChannel: (() => void) | null = null;
  let heartbeatHandle: unknown = null;
  let tickHandle: unknown = null;
  let tickFor: number | null = null;
  let lastSnapshotAt = 0;
  let attachedTo: string | null = null;
  const lifecycleOff: (() => void)[] = [];

  function set(patch: Partial<BattleState>): void {
    state = { ...state, ...patch };
    for (const l of listeners) l();
  }

  function scheduleTick(): void {
    const s = state.snapshot;
    const deadline = s ? clientDeadline(s, state.myRole) : null;
    if (deadline === tickFor && tickHandle !== null) return; // at most once per deadline
    if (tickHandle !== null) timers.clearTimeout(tickHandle);
    tickHandle = null;
    tickFor = deadline;
    if (deadline === null || !state.roomId) return;
    const delay = Math.max(0, deadline - deps.clock.serverNow()) + Math.floor(timers.random() * TICK_JITTER_MS);
    const roomId = state.roomId;
    tickHandle = timers.setTimeout(() => {
      tickHandle = null;
      void (async () => {
        const res = await deps.api.tick(roomId, state.snapshot?.version ?? 0);
        if (res.ok) applyReply(res.data);
        // If nothing changed (e.g. a friend is merely away), check again later.
        tickFor = null;
        scheduleTick();
      })();
    }, delay);
  }

  function apply(snapshot: RoomSnapshot): void {
    if (!gate.accept(snapshot)) return;
    lastSnapshotAt = timers.now();
    const pick = state.myPick;
    const q = snapshot.battle?.question;
    const keepPick = pick && q && q.index === pick.questionIndex && snapshot.battle?.number === state.snapshot?.battle?.number;
    set({ snapshot, status: 'ready', error: null, myPick: keepPick ? pick : null });
    scheduleTick();
  }

  function applyReply(reply: { snapshot: RoomSnapshot | null; role: SeatRole | null }): void {
    if (reply.role) set({ myRole: reply.role });
    if (reply.snapshot) apply(reply.snapshot);
  }

  async function refresh(): Promise<void> {
    const roomId = state.roomId;
    if (!roomId) return;
    const res = await deps.api.getRoom(roomId);
    if (res.ok) {
      gate.reset();
      applyReply(res.data);
    } else if (res.code !== 'OFFLINE') set({ error: res.code });
  }

  function detach(): void {
    attachedTo = null;
    unsubscribeChannel?.();
    unsubscribeChannel = null;
    if (heartbeatHandle !== null) timers.clearInterval(heartbeatHandle);
    heartbeatHandle = null;
    if (tickHandle !== null) timers.clearTimeout(tickHandle);
    tickHandle = null;
    tickFor = null;
    while (lifecycleOff.length) lifecycleOff.pop()?.();
  }

  function attach(roomId: string): void {
    detach();
    attachedTo = roomId;
    unsubscribeChannel = deps.transport.subscribe(
      roomId,
      (s) => apply(s),
      (status) => {
        set({ channel: status });
        if (status === 'live') void refresh(); // rule 2: reload on (re)subscribe
      },
    );
    heartbeatHandle = timers.setInterval(() => {
      void deps.heartbeat(roomId).catch(() => undefined);
      if (state.snapshot?.status === 'playing' && timers.now() - lastSnapshotAt > STALE_AFTER_MS) void refresh();
    }, HEARTBEAT_MS);
    void deps.heartbeat(roomId).catch(() => undefined);
    void deps.clock.sync(roomId).catch(() => undefined);
    if (deps.lifecycle) {
      lifecycleOff.push(
        deps.lifecycle.onForeground(() => {
          void deps.heartbeat(roomId).catch(() => undefined);
          void deps.clock.sync(roomId).catch(() => undefined);
          void refresh();
        }),
      );
    }
  }

  async function enter(res: Awaited<ReturnType<BattleApi['joinRoom']>>, shareUrl: string | null): Promise<boolean> {
    if (!res.ok) {
      set({ status: 'error', error: res.code });
      return false;
    }
    const reply: RoomReply = res.data;
    gate.reset();
    set({ roomId: reply.snapshot.roomId, myRole: reply.role, shareUrl, myPick: null, lastAnswerAccepted: null });
    apply(reply.snapshot);
    attach(reply.snapshot.roomId);
    return true;
  }

  async function simple(res: Promise<Awaited<ReturnType<BattleApi['start']>>>): Promise<boolean> {
    const r = await res;
    if (!r.ok) {
      set({ error: r.code });
      return false;
    }
    applyReply(r.data);
    return true;
  }

  return {
    getState: (): BattleState => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async createRoom(nickname: string): Promise<boolean> {
      set({ ...INITIAL, status: 'loading' });
      const res = await deps.api.createRoom(nickname);
      return enter(res, res.ok ? res.data.shareUrl : null);
    },
    async joinRoom(code: string, nickname: string): Promise<boolean> {
      set({ ...INITIAL, status: 'loading' });
      return enter(await deps.api.joinRoom(code, nickname), null);
    },
    async loadRoom(roomId: string): Promise<boolean> {
      if (state.roomId === roomId && state.snapshot) {
        // Same room (e.g. after navigating from Create/Join): make sure we're still listening.
        if (attachedTo !== roomId) {
          attach(roomId);
          void refresh();
        }
        return true;
      }
      set({ ...INITIAL, status: 'loading', roomId });
      const res = await deps.api.getRoom(roomId);
      return enter(res, null);
    },
    setSettings: (settings: { region: Region; difficulty: Difficulty }) =>
      state.roomId ? simple(deps.api.setSettings(state.roomId, settings)) : Promise.resolve(false),
    start: () => (state.roomId ? simple(deps.api.start(state.roomId)) : Promise.resolve(false)),
    rematch: () => (state.roomId ? simple(deps.api.rematch(state.roomId)) : Promise.resolve(false)),
    /** Sends my pick; elapsed time is measured from the moment the flag showed (`showAt`). */
    async answer(code: string): Promise<boolean> {
      const roomId = state.roomId;
      const q = state.snapshot?.battle?.question;
      if (!roomId || !q || q.reveal || state.myPick) return false;
      const clientElapsedMs = Math.max(0, Math.round(deps.clock.serverNow() - q.showAt));
      set({ myPick: { questionIndex: q.index, code } });
      const res = await deps.api.answer(roomId, q.index, code, clientElapsedMs);
      if (!res.ok) {
        // The server already has an answer for this question: keep the pick.
        if (res.code === 'ALREADY_ANSWERED') return false;
        // Otherwise the server never recorded it — roll back so the player can tap again.
        // Re-read: a snapshot may have changed the pick while the request was in flight.
        const pick: BattleState['myPick'] = state.myPick as BattleState['myPick'];
        const rollback = pick && pick.questionIndex === q.index && pick.code === code;
        set({ error: res.code, ...(rollback ? { myPick: null } : {}) });
        return false;
      }
      set({ lastAnswerAccepted: res.data.accepted });
      applyReply(res.data);
      return true;
    },
    async leave(): Promise<void> {
      const roomId = state.roomId;
      detach();
      set(INITIAL);
      gate.reset();
      if (roomId) await deps.api.leave(roomId);
    },
    refresh,
    /** Stops timers and the channel without leaving the room (e.g. screen unmount). */
    dispose(): void {
      detach();
    },
    reset(): void {
      detach();
      gate.reset();
      set(INITIAL);
    },
  };
}

export type BattleStore = ReturnType<typeof createBattleStore>;
