'use client';

import type { BattleState, CurrentUser } from '@flag-rumble/battle-client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { getBattleRuntime, type BattleRuntime } from '../../platform/battle';

const EMPTY: BattleState = {
  status: 'idle',
  roomId: null,
  snapshot: null,
  myRole: null,
  shareUrl: null,
  error: null,
  channel: 'none',
  myPick: null,
  lastAnswerAccepted: null,
};
const noop = () => () => undefined;

/** The battle store state, plus the runtime (null when battles are unavailable). */
export function useBattle(): { runtime: BattleRuntime | null; state: BattleState } {
  const [runtime] = useState(() => getBattleRuntime());
  const state = useSyncExternalStore(
    runtime ? runtime.store.subscribe : noop,
    () => (runtime ? runtime.store.getState() : EMPTY),
    () => EMPTY,
  );
  return { runtime, state };
}

/** Server time, re-rendered every `stepMs` (for countdowns and timers). */
export function useServerNow(runtime: BattleRuntime | null, stepMs = 200): number {
  const [now, setNow] = useState(() => (runtime ? runtime.clock.serverNow() : Date.now()));
  useEffect(() => {
    const id = window.setInterval(() => setNow(runtime ? runtime.clock.serverNow() : Date.now()), stepMs);
    return () => window.clearInterval(id);
  }, [runtime, stepMs]);
  return now;
}

/** The signed-in user (guest or account), kept fresh on auth changes. */
export function useCurrentUser(runtime: BattleRuntime | null): { user: CurrentUser | null; loading: boolean; reload: () => void } {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [pending, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const loading = runtime ? pending : false;
  useEffect(() => {
    if (!runtime) return;
    let alive = true;
    const load = async () => {
      await runtime.auth.ensureSession();
      const u = await runtime.auth.currentUser();
      if (alive) {
        setUser(u);
        setLoading(false);
      }
    };
    void load();
    const off = runtime.auth.onChange(() => void load());
    return () => {
      alive = false;
      off();
    };
  }, [runtime, version]);
  return { user, loading, reload: () => setVersion((v) => v + 1) };
}
