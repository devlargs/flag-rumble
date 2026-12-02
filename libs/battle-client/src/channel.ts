import type { RoomSnapshot } from '@flag-rumble/game-core';

export type ChannelStatus = 'connecting' | 'live' | 'error' | 'closed';

/** Minimal realtime transport so the store can be tested without a socket. */
export interface ChannelTransport {
  subscribe(roomId: string, onSnapshot: (s: RoomSnapshot) => void, onStatus: (s: ChannelStatus) => void): () => void;
}

/** Applies snapshots only when newer than the last one applied (realtime-events.md rule 1). */
export function createSnapshotGate() {
  let last = -1;
  let roomId: string | null = null;
  return {
    accept(s: RoomSnapshot): boolean {
      if (s.roomId !== roomId) {
        roomId = s.roomId;
        last = -1;
      }
      if (s.version <= last) return false;
      last = s.version;
      return true;
    },
    /** A full reload (GET) is always taken unless it's older. */
    reset(): void {
      last = -1;
      roomId = null;
    },
    get lastVersion() {
      return last;
    },
  };
}

type SupabaseLike = {
  realtime: { setAuth(token?: string | null): Promise<void> | void };
  channel(topic: string, opts: { config: { private: boolean } }): {
    on(type: 'broadcast', filter: { event: string }, cb: (msg: { payload: unknown }) => void): unknown;
    subscribe(cb: (status: string) => void): unknown;
  };
  removeChannel(ch: unknown): unknown;
};

/** Supabase Realtime transport: private `battle:<roomId>` topic, `snapshot` events. */
export function supabaseTransport(supabase: SupabaseLike, getToken: () => Promise<string | null>): ChannelTransport {
  return {
    subscribe(roomId, onSnapshot, onStatus) {
      let channel: ReturnType<SupabaseLike['channel']> | null = null;
      let closed = false;
      onStatus('connecting');
      void (async () => {
        await supabase.realtime.setAuth(await getToken());
        if (closed) return;
        channel = supabase.channel(`battle:${roomId}`, { config: { private: true } });
        channel.on('broadcast', { event: 'snapshot' }, (msg) => onSnapshot(msg.payload as RoomSnapshot));
        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') onStatus('live');
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus('error');
          else if (status === 'CLOSED') onStatus('closed');
        });
      })();
      return () => {
        closed = true;
        if (channel) void supabase.removeChannel(channel);
      };
    },
  };
}
