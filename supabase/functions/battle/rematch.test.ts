import type { World } from './testkit.ts';
import { currentAnswer, errorCode, makeWorld, playingRoom, snap } from './testkit.ts';

async function finish(w: World, roomId: string, host: Parameters<World['call']>[0], guest: Parameters<World['call']>[0]) {
  for (let i = 0; i < 10; i++) {
    const q = await currentAnswer(w, roomId);
    w.advance(q.showAt - w.now() + 1_000);
    await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 1_000 });
    await w.call(guest, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.wrong, clientElapsedMs: 1_000 });
    w.advance(3_000);
    await w.call(host, 'POST', `/rooms/${roomId}/tick`, {});
  }
}

describe('POST /rooms/:id/rematch', () => {
  it('starts a new battle only when both ask', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await playingRoom(w);
    expect(errorCode(await w.call(host, 'POST', `/rooms/${roomId}/rematch`))).toBe('WRONG_PHASE');
    await finish(w, roomId, host, guest);
    const done = await w.call(host, 'GET', `/rooms/${roomId}`);
    expect(snap(done).status).toBe('finished');
    expect(snap(done).battle!.result).toMatchObject({ reason: 'completed', outcome: { winner: 'host' } });
    const one = await w.call(guest, 'POST', `/rooms/${roomId}/rematch`);
    expect(snap(one).seats.guest!.wantsRematch).toBe(true);
    const both = await w.call(host, 'POST', `/rooms/${roomId}/rematch`);
    expect(snap(both).battle).toMatchObject({ number: 2, phase: 'countdown' });
  });

  it('records history only for confirmed accounts, counting results', async () => {
    const w = makeWorld();
    w.accounts.addAccount('guest-uid', 'mia@x.com', 'password1', true);
    const { roomId, host, guest } = await playingRoom(w, false);
    await finish(w, roomId, host, guest);
    expect(w.accounts.results).toHaveLength(1); // host is a guest session → nothing saved for them
    expect(w.accounts.results[0]).toMatchObject({ userId: 'guest-uid', result: 'loss', opponentNickname: 'Ana', opponentKind: 'guest', reason: 'completed' });
  });

  it('finished rooms close after 10 idle minutes (B16)', async () => {
    const w = makeWorld();
    const { roomId, host, guest } = await playingRoom(w);
    await finish(w, roomId, host, guest);
    w.advance(10 * 60_000);
    await w.call(null, 'POST', '/sweep', {}, { 'x-sweep-secret': 'sweep-secret' });
    expect((await w.repo.loadRoom(roomId))!).toMatchObject({ status: 'closed', closedReason: 'expired' });
  });
});
