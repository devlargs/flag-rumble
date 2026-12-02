import { makeWorld, playingRoom } from './testkit.ts';

describe('/sync', () => {
  it('issues a nonce and measures RTT once', async () => {
    const w = makeWorld();
    const { roomId, guest } = await playingRoom(w);
    const sync = await w.call(guest, 'GET', '/sync');
    const { nonce, serverNow } = sync.body as { nonce: string; serverNow: number };
    expect(serverNow).toBe(w.now());
    w.advance(180);
    const echo = await w.call(guest, 'POST', '/sync/echo', { nonce, roomId });
    expect((echo.body as { rttMs: number }).rttMs).toBe(180);
    expect((await w.repo.loadRoom(roomId))!.seats.guest!.rttMs).toBe(180);
    // single use
    expect((await w.call(guest, 'POST', '/sync/echo', { nonce, roomId })).status).toBe(422);
  });

  it('rejects forged or stale nonces', async () => {
    const w = makeWorld();
    const p = w.caller('p');
    const { nonce } = (await w.call(p, 'GET', '/sync')).body as { nonce: string };
    expect((await w.call(p, 'POST', '/sync/echo', { nonce: `${nonce.split('.')[0]}.deadbeef` })).status).toBe(422);
    w.advance(5_001);
    expect((await w.call(p, 'POST', '/sync/echo', { nonce })).status).toBe(422);
    expect((await w.call(p, 'POST', '/sync/echo', { nonce: 'garbage' })).status).toBe(422);
  });
});
