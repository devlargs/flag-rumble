import type { RoomSnapshot } from '../_shared/game-core.js';
import type { Broadcaster } from './ports.ts';

/** Sends `snapshot` to the private topic `battle:<roomId>` via the Realtime REST API. */
export class RealtimeBroadcaster implements Broadcaster {
  constructor(
    private readonly supabaseUrl: string,
    private readonly serviceKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async sendSnapshot(roomId: string, snapshot: RoomSnapshot): Promise<void> {
    const res = await this.fetchFn(`${this.supabaseUrl}/realtime/v1/api/broadcast`, {
      method: 'POST',
      headers: {
        apikey: this.serviceKey,
        authorization: `Bearer ${this.serviceKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ topic: `battle:${roomId}`, event: 'snapshot', payload: snapshot, private: true }],
      }),
    });
    if (!res.ok) throw new Error(`broadcast failed: ${res.status}`);
  }
}

/** Test double: records every snapshot sent. */
export class FakeBroadcaster implements Broadcaster {
  readonly sent: { roomId: string; snapshot: RoomSnapshot }[] = [];
  async sendSnapshot(roomId: string, snapshot: RoomSnapshot): Promise<void> {
    this.sent.push({ roomId, snapshot });
  }
}
