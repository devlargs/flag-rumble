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

export function useBattle(): { runtime: BattleRuntime | null; state: BattleState } {
  const [runtime] = useState(() => getBattleRuntime());
  const state = useSyncExternalStore(
    runtime ? runtime.store.subscribe : noop,
    () => (runtime ? runtime.store.getState() : EMPTY),
    () => EMPTY,
  );
  return { runtime, state };
}

export function useServerNow(runtime: BattleRuntime | null, stepMs = 200): number {
  const [now, setNow] = useState(() => (runtime ? runtime.clock.serverNow() : Date.now()));
  useEffect(() => {
    const id = setInterval(() => setNow(runtime ? runtime.clock.serverNow() : Date.now()), stepMs);
    return () => clearInterval(id);
  }, [runtime, stepMs]);
  return now;
}

export function useCurrentUser(runtime: BattleRuntime | null): { user: CurrentUser | null; loading: boolean; reload: () => void } {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [pending, setPending] = useState(true);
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
        setPending(false);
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

/** Account nickname if logged in, else the local solo profile (FR-036). */
export function useDefaultNickname(runtime: BattleRuntime | null, localNickname: string | null, ready: boolean): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    void (async () => {
      const me = runtime ? await runtime.auth.loadMe().catch(() => null) : null;
      if (alive) setValue(me?.nickname || localNickname || '');
    })();
    return () => {
      alive = false;
    };
  }, [runtime, localNickname, ready]);
  return value;
}
