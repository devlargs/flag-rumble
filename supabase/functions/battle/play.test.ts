import { currentAnswer, errorCode, joinedRoom, makeWorld, playingRoom, snap } from './testkit.ts';

describe('POST /rooms/:id/start', () => {
  it('host starts once a guest is in; guest cannot', async () => {
    const w = makeWorld();
    const host = w.caller('h');
    const created = await w.call(host, 'POST', '/rooms', { nickname: 'Ana' });
    const roomId = snap(created).roomId;
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/start`))).toBe('NEEDS_GUEST');
    const guest = w.caller('g');
    await w.call(guest, 'POST', '/rooms/join', { code: snap(created).code, nickname: 'Mia' });
    expect(errorCode(await w.call(guest, 'POST', `/rooms/${roomId}/start`))).toBe('NOT_HOST');
    const started = await w.call(host, 'POST', `/rooms/${roomId}/start`);
    expect(snap(started).battle).toMatchObject({ phase: 'countdown', number: 1 });
    expect(errorCode(await w.call(w.caller('x'), 'POST', `/rooms/${roomId}/start`))).toBe('NOT_MEMBER');
  });
});

describe('POST /rooms/:id/answer', () => {
  it('scores on the server, hides picks until both answered, rejects a second answer', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 2_000);
    const first = await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 1_900 });
    expect((first.body as { accepted: boolean }).accepted).toBe(true);
    expect(snap(first).battle!.question!.answered).toEqual({ host: true, guest: false });
    expect(snap(first).battle!.question!.reveal).toBeNull();
    expect(snap(first).battle!.scores.host).toBe(0);
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.wrong, clientElapsedMs: 1 }))).toBe(
      'ALREADY_ANSWERED',
    );
    const second = await w.call(guest, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.wrong, clientElapsedMs: 2_000 });
    const reveal = snap(second).battle!.question!.reveal!;
    expect(reveal.answer).toBe(q.answer);
    expect(reveal.host).toMatchObject({ picked: q.answer, correct: true });
    expect(reveal.guest).toMatchObject({ picked: q.wrong, correct: false, points: 0 });
    expect(w.repo.answers).toHaveLength(2);
  });

  it('marks a late answer as not accepted', async () => {
    const w = makeWorld();
    const { roomId, host } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 20_000 + 301);
    const res = await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 500 });
    expect((res.body as { accepted: boolean }).accepted).toBe(false);
  });

  it('validates the body', async () => {
    const w = makeWorld();
    const { roomId, host } = await playingRoom(w);
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/answer`, { code: 'FR' }))).toBe('BAD_REQUEST');
    const q = await currentAnswer(w, roomId);
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: 'ZZ', clientElapsedMs: 1 }))).toBe('BAD_CHOICE');
  });
});

describe('POST /rooms/:id/tick', () => {
  it('is a no-op before a deadline (no broadcast) and idempotent', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await playingRoom(w);
    const sent = w.broadcaster.sent.length;
    await w.call(host, 'POST', `/rooms/${roomId}/tick`, {});
    await w.call(guest, 'POST', `/rooms/${roomId}/tick`, {});
    expect(w.broadcaster.sent.length).toBe(sent);
  });

  it('closes a question at its deadline', async () => {
    const w = makeWorld();
    const { roomId, host } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 20_000 + 300);
    const res = await w.call(host, 'POST', `/rooms/${roomId}/tick`, {});
    expect(snap(res).battle!.phase).toBe('reveal');
  });

  it('retries on version conflicts, then reports BUSY', async () => {
    const w = makeWorld();
    const { roomId, host } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 20_300);
    w.repo.failNextSaves = 2;
    expect((await w.call(host, 'POST', `/rooms/${roomId}/tick`, {})).status).toBe(200);
    w.advance(3_000);
    w.repo.failNextSaves = 3;
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/tick`, {}))).toBe('BUSY');
  });

  it('only members may tick', async () => {
    const w = makeWorld();
    const { roomId } = await playingRoom(w);
    expect(errorCode(await w.call(w.caller('x'), 'POST', `/rooms/${roomId}/tick`, {}))).toBe('NOT_MEMBER');
  });
});

describe('POST /rooms/:id/settings', () => {
  it('host sets valid settings; bad values rejected', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await joinedRoom(w);
    const res = await w.call(host, 'POST', `/rooms/${roomId}/settings`, { region: 'Europe', difficulty: 'hard' });
    expect(snap(res).settings).toEqual({ region: 'Europe', difficulty: 'hard' });
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/settings`, { region: 'Mars', difficulty: 'hard' }))).toBe('BAD_SETTINGS');
    expect(errorCode(await w.call(guest, 'POST', `/rooms/${roomId}/settings`, { region: 'Asia', difficulty: 'easy' }))).toBe('NOT_HOST');
  });
});

describe('POST /sweep', () => {
  it('needs the secret', async () => {
    const w = makeWorld();
    expect((await w.call(null, 'POST', '/sweep', {}, {})).status).toBe(403);
    expect((await w.call(null, 'POST', '/sweep', {}, { 'x-sweep-secret': 'wrong-secret' })).status).toBe(403);
  });

  it('cancels a battle where both players vanished and closes expired rooms', async () => {
    const w = makeWorld();
    const { roomId } = await playingRoom(w);
    const idle = await w.call(w.caller('lonely'), 'POST', '/rooms', { nickname: 'Solo' });
    w.advance(11 * 60_000);
    const res = await w.call(null, 'POST', '/sweep', {}, { 'x-sweep-secret': 'sweep-secret' });
    expect((res.body as { processed: number }).processed).toBe(2);
    expect((await w.repo.loadRoom(roomId))!.closedReason).toBe('cancelled');
    expect((await w.repo.loadRoom(snap(idle).roomId))!.closedReason).toBe('expired');
    expect(w.accounts.results).toHaveLength(0); // no history for cancelled battles
  });

  it('a heartbeat (touch_seat) keeps a player in; the vanished one forfeits', async () => {
    const w = makeWorld();
    const { roomId } = await playingRoom(w);
    w.advance(31_000);
    w.repo.lastSeen.set(`${roomId}:host-uid`, w.now());
    await w.call(null, 'POST', '/sweep', {}, { 'x-sweep-secret': 'sweep-secret' });
    const room = (await w.repo.loadRoom(roomId))!;
    expect(room.battle!.result).toMatchObject({ reason: 'forfeit', outcome: { winner: 'host' } });
  });
});
