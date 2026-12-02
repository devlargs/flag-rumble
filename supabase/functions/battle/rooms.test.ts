import { errorCode, joinedRoom, makeWorld, snap } from './testkit.ts';

describe('POST /rooms', () => {
  it('creates a waiting room with a code and share link', async () => {
    const w = makeWorld();
    const res = await w.call(w.caller('host-uid'), 'POST', '/rooms', { nickname: 'Ana' });
    expect(res.status).toBe(201);
    const body = res.body as { code: string; shareUrl: string; role: string };
    expect(body.code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    expect(body.shareUrl).toBe(`https://flagrumble.test/join/${body.code}`);
    expect(body.role).toBe('host');
    expect(snap(res).seats.host.nickname).toBe('Ana');
    expect(JSON.stringify(res.body)).not.toContain('host-uid');
  });

  it('rejects a bad nickname and requires sign-in', async () => {
    const w = makeWorld();
    expect(errorCode(await w.call(w.caller('h'), 'POST', '/rooms', { nickname: '' }))).toBe('BAD_NICKNAME');
    expect((await w.call(null, 'POST', '/rooms', { nickname: 'Ana' })).status).toBe(401);
  });

  it('uses the account nickname when none is given', async () => {
    const w = makeWorld();
    w.accounts.addAccount('acc', 'a@x.com', 'password1');
    w.accounts.nicknames.set('acc', 'Zoe');
    const res = await w.call(w.caller('acc', false), 'POST', '/rooms', { nickname: '' });
    expect(snap(res).seats.host).toMatchObject({ nickname: 'Zoe', kind: 'account' });
  });

  it('retries when a code is taken', async () => {
    const w = makeWorld();
    const insert = w.repo.insertRoom.bind(w.repo);
    let calls = 0;
    w.repo.insertRoom = async (room) => (++calls === 1 ? false : insert(room));
    expect((await w.call(w.caller('h'), 'POST', '/rooms', { nickname: 'Ana' })).status).toBe(201);
    expect(calls).toBe(2);
  });
});

describe('POST /rooms/join', () => {
  it('joins by code (any case/spaces) and broadcasts', async () => {
    const w = makeWorld();
    const { roomId } = await joinedRoom(w);
    const room = await w.repo.loadRoom(roomId);
    expect(room!.seats.guest!.nickname).toBe('Mia');
    expect(w.broadcaster.sent.at(-1)!.snapshot.seats.guest!.nickname).toBe('Mia');
  });

  it('accepts lowercase codes with spaces', async () => {
    const w = makeWorld();
    const created = await w.call(w.caller('h'), 'POST', '/rooms', { nickname: 'Ana' });
    const code = snap(created).code.toLowerCase();
    const res = await w.call(w.caller('g'), 'POST', '/rooms/join', { code: `${code.slice(0, 3)} ${code.slice(3)}`, nickname: 'Mia' });
    expect(res.status).toBe(200);
    expect((res.body as { role: string }).role).toBe('guest');
  });

  it('third player gets ROOM_FULL; a seated player rejoins', async () => {
    const w = makeWorld();
    const { code, guest } = await joinedRoom(w);
    expect(errorCode(await w.call(w.caller('third'), 'POST', '/rooms/join', { code, nickname: 'Leo' }))).toBe('ROOM_FULL');
    const again = await w.call(guest, 'POST', '/rooms/join', { code, nickname: '' });
    expect(again.status).toBe(200);
    expect((again.body as { role: string }).role).toBe('guest');
  });

  it('unknown code → NOT_FOUND, and 10 failures a minute → RATE_LIMITED', async () => {
    const w = makeWorld();
    const p = w.caller('p');
    for (let i = 0; i < 10; i++) {
      expect(errorCode(await w.call(p, 'POST', '/rooms/join', { code: 'ZZZZZZ', nickname: 'Pat' }))).toBe('NOT_FOUND');
    }
    expect(errorCode(await w.call(p, 'POST', '/rooms/join', { code: 'ZZZZZZ', nickname: 'Pat' }))).toBe('RATE_LIMITED');
    w.advance(61_000);
    expect(errorCode(await w.call(p, 'POST', '/rooms/join', { code: 'bad!', nickname: 'Pat' }))).toBe('NOT_FOUND');
  });
});

describe('GET /rooms/:id', () => {
  it('returns the snapshot to members only', async () => {
    const w = makeWorld();
    const { roomId, host } = await joinedRoom(w);
    const res = await w.call(host, 'GET', `/rooms/${roomId}`);
    expect(res.status).toBe(200);
    expect((res.body as { serverNow: number }).serverNow).toBe(w.now());
    expect(errorCode(await w.call(w.caller('x'), 'GET', `/rooms/${roomId}`))).toBe('NOT_MEMBER');
    expect(errorCode(await w.call(host, 'GET', '/rooms/nope'))).toBe('NOT_FOUND');
  });
});

describe('POST /rooms/:id/leave', () => {
  it('guest leaving keeps the room open; host leaving closes it; idempotent', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await joinedRoom(w);
    const left = await w.call(guest, 'POST', `/rooms/${roomId}/leave`);
    expect(snap(left).status).toBe('waiting');
    expect(snap(left).lastEvent).toEqual({ type: 'guestLeft', nickname: 'Mia' });
    expect((await w.call(guest, 'POST', `/rooms/${roomId}/leave`)).status).toBe(200);
    const closed = await w.call(host, 'POST', `/rooms/${roomId}/leave`);
    expect(snap(closed)).toMatchObject({ status: 'closed', closedReason: 'hostLeft' });
  });
});

describe('routing', () => {
  it('unknown routes → 404', async () => {
    const w = makeWorld();
    expect((await w.call(w.caller('a'), 'GET', '/nope')).status).toBe(404);
    expect((await w.call(w.caller('a'), 'POST', '/rooms/x/dance')).status).toBe(404);
  });
});
