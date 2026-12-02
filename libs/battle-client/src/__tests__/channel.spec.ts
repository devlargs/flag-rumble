import type { RoomSnapshot } from '@flag-rumble/game-core';
import { createSnapshotGate, supabaseTransport } from '../channel';

const snap = (version: number, roomId = 'r1') => ({ roomId, version }) as RoomSnapshot;

describe('snapshot gate', () => {
  it('applies only newer versions', () => {
    const gate = createSnapshotGate();
    expect(gate.accept(snap(1))).toBe(true);
    expect(gate.accept(snap(3))).toBe(true);
    expect(gate.accept(snap(2))).toBe(false);
    expect(gate.accept(snap(3))).toBe(false);
    expect(gate.lastVersion).toBe(3);
  });

  it('starts over for another room or after reset', () => {
    const gate = createSnapshotGate();
    gate.accept(snap(5));
    expect(gate.accept(snap(1, 'r2'))).toBe(true);
    gate.reset();
    expect(gate.accept(snap(0, 'r2'))).toBe(true);
  });
});

describe('supabase transport', () => {
  it('joins the private room topic with the user token and forwards snapshots', async () => {
    const events: string[] = [];
    let handler: ((m: { payload: unknown }) => void) | null = null;
    let statusCb: ((s: string) => void) | null = null;
    const channel = {
      on: (_t: string, f: { event: string }, cb: (m: { payload: unknown }) => void) => {
        events.push(`on:${f.event}`);
        handler = cb;
        return channel;
      },
      subscribe: (cb: (s: string) => void) => {
        statusCb = cb;
        return channel;
      },
    };
    const supabase = {
      realtime: { setAuth: (t?: string | null) => void events.push(`auth:${t}`) },
      channel: (topic: string, opts: { config: { private: boolean } }) => {
        events.push(`channel:${topic}:${opts.config.private}`);
        return channel;
      },
      removeChannel: () => void events.push('removed'),
    };
    const got: RoomSnapshot[] = [];
    const statuses: string[] = [];
    const off = supabaseTransport(supabase, async () => 'tok').subscribe('r1', (s) => got.push(s), (s) => statuses.push(s));
    await new Promise((r) => setTimeout(r, 0));
    expect(events).toEqual(['auth:tok', 'channel:battle:r1:true', 'on:snapshot']);
    statusCb!('SUBSCRIBED');
    handler!({ payload: snap(1) });
    statusCb!('CHANNEL_ERROR');
    statusCb!('CLOSED');
    expect(got).toHaveLength(1);
    expect(statuses).toEqual(['connecting', 'live', 'error', 'closed']);
    off();
    expect(events.at(-1)).toBe('removed');
  });
});
