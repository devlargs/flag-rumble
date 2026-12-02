import { createClock } from '../clock';

describe('clock', () => {
  it('picks the sample with the lowest RTT and echoes each nonce', async () => {
    let local = 1_000;
    const server = 50_000; // server is 49 s ahead
    const rtts = [400, 100, 250];
    const echoes: string[] = [];
    let i = 0;
    const api = {
      sync: async () => {
        const rtt = rtts[i++] as number;
        const serverNow = local + 49_000 + rtt / 2;
        local += rtt;
        return { ok: true as const, data: { serverNow, nonce: `n${i}` } };
      },
      syncEcho: async (nonce: string) => {
        echoes.push(nonce);
        return { ok: true as const, data: { serverNow: server, rttMs: 1 } };
      },
    };
    const clock = createClock(api, () => local);
    expect(clock.serverNow()).toBe(local);
    await clock.sync('room');
    expect(clock.offsetMs).toBe(49_000);
    expect(echoes).toEqual(['n1', 'n2', 'n3']);
    expect(clock.serverNow()).toBe(local + 49_000);
  });

  it('keeps the old offset when every sample fails', async () => {
    const clock = createClock(
      { sync: async () => ({ ok: false as const, code: 'OFFLINE', status: 0 }), syncEcho: async () => ({ ok: false as const, code: 'OFFLINE', status: 0 }) },
      () => 5,
    );
    await clock.sync();
    expect(clock.offsetMs).toBe(0);
  });
});
