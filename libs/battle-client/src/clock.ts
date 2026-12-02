import type { BattleApi } from './api';

export interface Clock {
  /** Estimated server time in ms (`Date.now() + offset`). */
  serverNow(): number;
  readonly offsetMs: number;
  /** Re-measures the offset (3 samples, lowest RTT wins) and reports RTT to the room. */
  sync(roomId?: string): Promise<void>;
}

/** Clock offset estimate from `/sync` (R3/R4). */
export function createClock(api: Pick<BattleApi, 'sync' | 'syncEcho'>, now: () => number = () => Date.now()): Clock {
  let offset = 0;
  return {
    serverNow: () => now() + offset,
    get offsetMs() {
      return offset;
    },
    async sync(roomId?: string) {
      let best: { rtt: number; offset: number; nonce: string } | null = null;
      for (let i = 0; i < 3; i++) {
        const sent = now();
        const res = await api.sync();
        const received = now();
        if (!res.ok) continue;
        const rtt = received - sent;
        const estimate = res.data.serverNow + rtt / 2 - received;
        if (!best || rtt < best.rtt) best = { rtt, offset: estimate, nonce: res.data.nonce };
        // Echo the freshest nonce so the server measures our RTT itself.
        await api.syncEcho(res.data.nonce, roomId);
      }
      if (best) offset = Math.round(best.offset);
    },
  };
}
