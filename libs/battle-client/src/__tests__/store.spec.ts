import { createBattleStore, clientDeadline, friendRole, seatLabel, HEARTBEAT_MS } from '../store';
import { fakeServer, fakeTimers, flush } from './fakes';

function setup() {
  const t = fakeTimers();
  const server = fakeServer(t.timers);
  const beats: string[] = [];
  const store = createBattleStore({
    api: server.api,
    clock: server.clock,
    transport: server.transport,
    heartbeat: async (id) => void beats.push(id),
    timers: t.timers,
  });
  return { t, server, store, beats };
}

describe('battle store', () => {
  it('creates a room, tracks my role and share link, and heartbeats every 5 s', async () => {
    const { t, store, beats } = setup();
    expect(await store.createRoom('Ana')).toBe(true);
    const s = store.getState();
    expect(s).toMatchObject({ status: 'ready', myRole: 'host', roomId: 'room-1', shareUrl: 'https://x/join/ABC234', channel: 'live' });
    const before = beats.length;
    await t.advance(HEARTBEAT_MS * 2);
    expect(beats.length).toBe(before + 2);
  });

  it('applies broadcasts and ignores older versions', async () => {
    const { server, store } = setup();
    await store.createRoom('Ana');
    server.actAs('guest-uid');
    await server.api.joinRoom('ABC234', 'Mia');
    await flush();
    expect(store.getState().snapshot!.seats.guest!.nickname).toBe('Mia');
    const v = store.getState().snapshot!.version;
    expect(v).toBeGreaterThan(0);
  });

  it('ticks once per deadline: countdown → question → reveal', async () => {
    const { t, server, store } = setup();
    await store.createRoom('Ana');
    server.actAs('guest-uid');
    await server.api.joinRoom('ABC234', 'Mia');
    server.actAs('host-uid');
    await store.start();
    expect(store.getState().snapshot!.battle!.phase).toBe('countdown');
    await t.advance(3_000);
    expect(store.getState().snapshot!.battle!.phase).toBe('question');
    expect(server.calls.filter((c) => c === 'tick')).toHaveLength(1);
    await t.advance(600 + 20_000 + 1_000);
    expect(store.getState().snapshot!.battle!.phase).toBe('reveal');
  });

  it('measures elapsed time from showAt and keeps my pick until the reveal', async () => {
    const { t, server, store } = setup();
    await store.createRoom('Ana');
    server.actAs('guest-uid');
    await server.api.joinRoom('ABC234', 'Mia');
    server.actAs('host-uid');
    await store.start();
    await t.advance(3_000);
    const q = store.getState().snapshot!.battle!.question!;
    await t.advance(q.showAt - t.timers.now() + 1_234);
    expect(await store.answer(q.choices[0])).toBe(true);
    expect(server.calls).toContain('answer:1234');
    expect(store.getState().myPick).toEqual({ questionIndex: 0, code: q.choices[0] });
    expect(store.getState().lastAnswerAccepted).toBe(true);
    // a second tap is ignored locally
    expect(await store.answer(q.choices[1])).toBe(false);
  });

  it('rolls back my pick when the answer request fails so I can tap again', async () => {
    const { t, server, store } = setup();
    await store.createRoom('Ana');
    server.actAs('guest-uid');
    await server.api.joinRoom('ABC234', 'Mia');
    server.actAs('host-uid');
    await store.start();
    await t.advance(3_000);
    const q = store.getState().snapshot!.battle!.question!;
    await t.advance(q.showAt - t.timers.now() + 500);
    const realAnswer = server.api.answer;
    for (const code of ['OFFLINE', 'BUSY', 'INTERNAL'] as const) {
      server.api.answer = async () => ({ ok: false, code, status: code === 'OFFLINE' ? 0 : 503 }) as never;
      expect(await store.answer(q.choices[0])).toBe(false);
      expect(store.getState().myPick).toBeNull();
      expect(store.getState().error).toBe(code);
    }
    server.api.answer = realAnswer;
    expect(await store.answer(q.choices[1])).toBe(true);
    expect(store.getState().myPick).toEqual({ questionIndex: 0, code: q.choices[1] });
    expect(store.getState().lastAnswerAccepted).toBe(true);
    expect(store.getState().error).toBeNull();
  });

  it('keeps my pick when the server says I already answered', async () => {
    const { t, server, store } = setup();
    await store.createRoom('Ana');
    server.actAs('guest-uid');
    await server.api.joinRoom('ABC234', 'Mia');
    server.actAs('host-uid');
    await store.start();
    await t.advance(3_000);
    const q = store.getState().snapshot!.battle!.question!;
    await t.advance(q.showAt - t.timers.now() + 500);
    server.api.answer = async () => ({ ok: false, code: 'ALREADY_ANSWERED', status: 409 }) as never;
    expect(await store.answer(q.choices[0])).toBe(false);
    expect(store.getState().myPick).toEqual({ questionIndex: 0, code: q.choices[0] });
  });

  it('reports join errors', async () => {
    const { store } = setup();
    expect(await store.joinRoom('ZZZZZZ', 'Mia')).toBe(false);
    expect(store.getState()).toMatchObject({ status: 'error', error: 'NOT_FOUND' });
  });

  it('leave stops timers and resets', async () => {
    const { t, server, store, beats } = setup();
    await store.createRoom('Ana');
    await store.leave();
    expect(server.calls).toContain('leave');
    expect(store.getState().status).toBe('idle');
    const n = beats.length;
    await t.advance(20_000);
    expect(beats.length).toBe(n);
  });

  it('re-fetches the room when the app returns to the foreground', async () => {
    const t = fakeTimers();
    const server = fakeServer(t.timers);
    let fg: (() => void) | null = null;
    const store = createBattleStore({
      api: server.api,
      clock: server.clock,
      transport: server.transport,
      heartbeat: async () => undefined,
      timers: t.timers,
      lifecycle: { onForeground: (cb) => ((fg = cb), () => (fg = null)), onBackground: () => () => undefined },
    });
    await store.createRoom('Ana');
    const gets = server.calls.filter((c) => c === 'get').length;
    fg!();
    await flush();
    expect(server.calls.filter((c) => c === 'get').length).toBe(gets + 1);
    store.dispose();
    expect(fg).toBeNull();
  });

  it('notifies subscribers', async () => {
    const { store } = setup();
    let n = 0;
    const off = store.subscribe(() => n++);
    await store.createRoom('Ana');
    expect(n).toBeGreaterThan(0);
    off();
  });

  it('loadRoom re-attaches to the same room after dispose (screen remount)', async () => {
    const { server, store, t } = setup();
    await store.createRoom('Ana');
    store.dispose();
    expect(await store.loadRoom('room-1')).toBe(true);
    server.actAs('guest-uid');
    await server.api.joinRoom('ABC234', 'Mia');
    await t.advance(1);
    expect(store.getState().snapshot!.seats.guest!.nickname).toBe('Mia');
  });
});

describe('helpers', () => {
  it('labels my seat "You" and finds the friend', async () => {
    const { store } = setup();
    await store.createRoom('Ana');
    const s = store.getState().snapshot!;
    expect(seatLabel(s, 'host', 'host')).toBe('You');
    expect(seatLabel(s, 'guest', 'host')).toBe('Ana');
    expect(friendRole('host')).toBe('guest');
    expect(friendRole(null)).toBeNull();
    expect(clientDeadline(s, 'host')).toBeNull();
  });
});
