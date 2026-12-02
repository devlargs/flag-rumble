import type { World } from './testkit.ts';
import { currentAnswer, errorCode, makeWorld, playingRoom } from './testkit.ts';

// A Realtime outage after a committed save must not 500 the request or drop
// history/stats/answers (issue #3).

function confirmedWorld(): World {
  const w = makeWorld();
  w.accounts.addAccount('host-uid', 'ana@x.com', 'password1', true);
  w.accounts.addAccount('guest-uid', 'mia@x.com', 'password1', true);
  return w;
}

describe('failing broadcaster', () => {
  it('leave: returns 200 and still records history for both players', async () => {
    const w = confirmedWorld();
    const { roomId, host } = await playingRoom(w, false);
    w.broadcaster.failing = true;
    const res = await w.call(host, 'POST', `/rooms/${roomId}/leave`);
    expect(res.status).toBe(200);
    expect((await w.repo.loadRoom(roomId))!.battle!.result).toMatchObject({ reason: 'forfeit', outcome: { winner: 'guest' } });
    expect(w.accounts.results.map((r) => [r.userId, r.result])).toEqual(
      expect.arrayContaining([
        ['host-uid', 'loss'],
        ['guest-uid', 'win'],
      ]),
    );
    expect(w.accounts.results).toHaveLength(2);
  });

  it('answer: returns 200, writes the audit row, and records history on the final answer', async () => {
    const w = confirmedWorld();
    const { roomId, host, guest } = await playingRoom(w, false);
    const sentBefore = w.broadcaster.sent.length;
    w.broadcaster.failing = true;
    for (let i = 0; i < 10; i++) {
      const q = await currentAnswer(w, roomId);
      w.advance(q.showAt - w.now() + 1_000);
      const a = await w.call(host, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.answer, clientElapsedMs: 1_000 });
      const b = await w.call(guest, 'POST', `/rooms/${roomId}/answer`, { questionIndex: q.index, code: q.wrong, clientElapsedMs: 1_000 });
      expect(errorCode(a)).toBeUndefined();
      expect(errorCode(b)).toBeUndefined();
      expect([a.status, b.status]).toEqual([200, 200]);
      w.advance(3_000);
      expect((await w.call(host, 'POST', `/rooms/${roomId}/tick`, {})).status).toBe(200);
    }
    expect(w.repo.answers).toHaveLength(20);
    expect((await w.repo.loadRoom(roomId))!.battle!.result).toMatchObject({ reason: 'completed', outcome: { winner: 'host' } });
    expect(w.accounts.results).toHaveLength(2);
    expect(w.broadcaster.sent).toHaveLength(sentBefore);
  });

  it('sweep: counts the room as processed and records history for a forfeit', async () => {
    const w = confirmedWorld();
    const { roomId } = await playingRoom(w, false);
    w.advance(31_000);
    w.repo.lastSeen.set(`${roomId}:host-uid`, w.now());
    w.broadcaster.failing = true;
    const res = await w.call(null, 'POST', '/sweep', {}, { 'x-sweep-secret': 'sweep-secret' });
    expect(res.status).toBe(200);
    expect((res.body as { processed: number }).processed).toBe(1);
    expect((await w.repo.loadRoom(roomId))!.battle!.result).toMatchObject({ reason: 'forfeit', outcome: { winner: 'host' } });
    expect(w.accounts.results).toHaveLength(2);
  });
});
