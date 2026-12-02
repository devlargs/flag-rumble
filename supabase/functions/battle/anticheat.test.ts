import { currentAnswer, errorCode, makeWorld, playingRoom } from './testkit.ts';

// quickstart.md §7 (SC-005), against the handlers with an in-memory store.
describe('anti-cheat', () => {
  it('GET /rooms/:id during a question has no answer, picks, seed or user ids', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 500);
    await w.call(guest, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 400 });
    const json = JSON.stringify((await w.call(host, 'GET', `/rooms/${roomId}`)).body);
    for (const word of ['"answer"', '"picked"', '"seed"', '"userId"', 'host-uid', 'guest-uid']) expect(json).not.toContain(word);
    for (const s of w.broadcaster.sent) {
      const text = JSON.stringify(s.snapshot);
      expect(text).not.toContain('"seed"');
      expect(text).not.toContain('-uid');
    }
  });

  it('a second answer is refused', async () => {
    const w = makeWorld();
    const { roomId, host } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.wrong, clientElapsedMs: 1 });
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 1 }))).toBe(
      'ALREADY_ANSWERED',
    );
  });

  it('claiming 0 ms after 5 s only earns points for ≥ 4 s elapsed', async () => {
    const w = makeWorld();
    const { roomId, host } = await playingRoom(w);
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 5_000);
    await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 0 });
    const room = (await w.repo.loadRoom(roomId))!;
    expect(room.battle!.questions[q.index]!.answers.host!.elapsedUsedMs).toBeGreaterThanOrEqual(4_000);
  });

  it('a player cannot act as the other seat', async () => {
    const w = makeWorld();
    const { roomId, guest } = await playingRoom(w);
    // role comes from the JWT uid, never the body
    const q = await currentAnswer(w, roomId);
    await w.call(guest, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 1, role: 'host' });
    const room = (await w.repo.loadRoom(roomId))!;
    expect(room.battle!.questions[q.index]!.answers.host).toBeNull();
    expect(room.battle!.questions[q.index]!.answers.guest).not.toBeNull();
  });
});
