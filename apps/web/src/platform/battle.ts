'use client';

import {
  createApi,
  createAuth,
  createBattleStore,
  createClock,
  createSupabase,
  resolveConfig,
  supabaseTransport,
  type BattleApi,
  type BattleAuth,
  type BattleConfig,
  type BattleStore,
  type Clock,
  type KeyValueStorage,
  type Lifecycle,
} from '@flag-rumble/battle-client';

/** Battle settings come from public env vars; missing → battles show the offline gate (FR-033). */
export const battleConfig: BattleConfig = resolveConfig({
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  webOrigin: process.env.NEXT_PUBLIC_WEB_ORIGIN || (typeof window !== 'undefined' ? window.location.origin : undefined),
});

const storage: KeyValueStorage = {
  getItem: (k) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      // private mode: the session just isn't remembered
    }
  },
  removeItem: (k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore
    }
  },
};

const lifecycle: Lifecycle = {
  onForeground(cb) {
    const handler = () => {
      if (document.visibilityState === 'visible') cb();
    };
    document.addEventListener('visibilitychange', handler);
    window.addEventListener('online', cb);
    return () => {
      document.removeEventListener('visibilitychange', handler);
      window.removeEventListener('online', cb);
    };
  },
  onBackground(cb) {
    const handler = () => {
      if (document.visibilityState === 'hidden') cb();
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  },
};

export interface BattleRuntime {
  readonly api: BattleApi;
  readonly auth: BattleAuth;
  readonly clock: Clock;
  readonly store: BattleStore;
  readonly webOrigin: string;
}

let runtime: BattleRuntime | null = null;

/** Lazily builds the battle runtime once per page load (solo never loads Supabase). */
export function getBattleRuntime(): BattleRuntime | null {
  if (!battleConfig.available || typeof window === 'undefined') return null;
  if (runtime) return runtime;
  const config = battleConfig;
  const supabase = createSupabase(config.supabaseUrl, config.anonKey, storage, true);
  let auth: BattleAuth | null = null;
  const getToken = () => (auth ? auth.getToken() : Promise.resolve(null));
  const api = createApi({ functionsUrl: config.functionsUrl, anonKey: config.anonKey, getToken });
  auth = createAuth(supabase, api, { confirmed: `${config.webOrigin}/account/confirmed` });
  const clock = createClock(api);
  const store = createBattleStore({
    api,
    clock,
    transport: supabaseTransport(supabase, getToken),
    lifecycle,
    heartbeat: async (roomId) => {
      await supabase.rpc('touch_seat', { p_room_id: roomId });
    },
  });
  runtime = { api, auth, clock, store, webOrigin: config.webOrigin };
  return runtime;
}

export function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}
