import { battleReducer } from '../reducer';
import { ROOM_IDLE_MS } from '../constants';
import { apply, fullRoom, GUEST, HOST, T0, waitingRoom } from './helpers';

describe('createRoom', () => {
  it('starts waiting with the host seated and a 10-minute expiry', () => {
    const room = waitingRoom();
    expect(room.status).toBe('waiting');
    expect(room.seats.host.userId).toBe(HOST);
    expect(room.seats.guest).toBeNull();
    expect(room.expiresAt).toBe(T0 + ROOM_IDLE_MS);
    expect(room.settings).toEqual({ region: 'World', difficulty: 'easy' });
  });
});

describe('B2 JOIN', () => {
  it('seats the guest and notes the join', () => {
    const room = fullRoom();
    expect(room.seats.guest?.nickname).toBe('Mia');
    expect(room.seats.guest?.kind).toBe('account');
    expect(room.lastEvent).toEqual({ type: 'guestJoined', nickname: 'Mia' });
  });

  it('rejects a third player', () => {
    expect(battleReducer(fullRoom(), { type: 'JOIN', userId: 'x', nickname: 'Zed', kind: 'guest', now: T0 })).toEqual({
      ok: false,
      error: 'ROOM_FULL',
    });
  });

  it('rejects joining a closed room', () => {
    const closed = apply(waitingRoom(), { type: 'LEAVE', role: 'host', now: T0 });
    expect(battleReducer(closed, { type: 'JOIN', userId: GUEST, nickname: 'Mia', kind: 'guest', now: T0 })).toEqual({
      ok: false,
      error: 'ROOM_CLOSED',
    });
  });

  it('rejects a bad nickname', () => {
    for (const nickname of ['', '   ', 'a'.repeat(13), '<script>']) {
      expect(battleReducer(waitingRoom(), { type: 'JOIN', userId: GUEST, nickname, kind: 'guest', now: T0 })).toEqual({
        ok: false,
        error: 'BAD_NICKNAME',
      });
    }
  });

  it('lets a seated player rejoin and refreshes their last-seen time', () => {
    const room = apply(fullRoom(), { type: 'JOIN', userId: GUEST, nickname: 'Other', kind: 'guest', now: T0 + 5_000 });
    expect(room.seats.guest?.nickname).toBe('Mia');
    expect(room.seats.guest?.lastSeenAt).toBe(T0 + 5_000);
    const host = apply(fullRoom(), { type: 'JOIN', userId: HOST, nickname: 'Ana', kind: 'guest', now: T0 + 1 });
    expect(host.seats.host.lastSeenAt).toBe(T0 + 1);
  });
});

describe('B14 LEAVE while waiting', () => {
  it('host leaving closes the room', () => {
    const room = apply(fullRoom(), { type: 'LEAVE', role: 'host', now: T0 + 1 });
    expect(room.status).toBe('closed');
    expect(room.closedReason).toBe('hostLeft');
  });

  it('guest leaving frees the seat, keeps the code and restarts the expiry', () => {
    const before = fullRoom();
    const room = apply(before, { type: 'LEAVE', role: 'guest', now: T0 + 60_000 });
    expect(room.status).toBe('waiting');
    expect(room.code).toBe(before.code);
    expect(room.seats.guest).toBeNull();
    expect(room.expiresAt).toBe(T0 + 60_000 + ROOM_IDLE_MS);
    expect(room.lastEvent).toEqual({ type: 'guestLeft', nickname: 'Mia' });
    // the same code works for a new guest
    const again = apply(room, { type: 'JOIN', userId: 'new', nickname: 'Leo', kind: 'guest', now: T0 + 61_000 });
    expect(again.seats.guest?.nickname).toBe('Leo');
  });

  it('is idempotent for closed rooms and empty seats', () => {
    const closed = apply(waitingRoom(), { type: 'LEAVE', role: 'host', now: T0 });
    expect(apply(closed, { type: 'LEAVE', role: 'host', now: T0 + 1 })).toBe(closed);
    const waiting = waitingRoom();
    expect(apply(waiting, { type: 'LEAVE', role: 'guest', now: T0 })).toBe(waiting);
  });
});

describe('HEARTBEAT and SET_RTT', () => {
  it('updates last seen and rtt', () => {
    const room = apply(fullRoom(), { type: 'HEARTBEAT', role: 'guest', now: T0 + 9 }, { type: 'SET_RTT', role: 'guest', rttMs: 123.6 });
    expect(room.seats.guest?.lastSeenAt).toBe(T0 + 9);
    expect(room.seats.guest?.rttMs).toBe(124);
  });

  it('ignores an empty seat', () => {
    const room = waitingRoom();
    expect(apply(room, { type: 'HEARTBEAT', role: 'guest', now: T0 })).toBe(room);
  });
});

describe('B16 SWEEP for waiting rooms', () => {
  it('closes a waiting room after its expiry', () => {
    const room = waitingRoom();
    expect(apply(room, { type: 'SWEEP', now: T0 + ROOM_IDLE_MS - 1 })).toBe(room);
    const swept = apply(room, { type: 'SWEEP', now: T0 + ROOM_IDLE_MS });
    expect(swept.status).toBe('closed');
    expect(swept.closedReason).toBe('expired');
  });
});
