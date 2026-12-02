import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  type Lifecycle,
} from '@flag-rumble/battle-client';
import { AppState } from 'react-native';

/** Same on iPhone and Android. Missing settings → battles show the offline gate (FR-033). */
export const battleConfig: BattleConfig = resolveConfig({
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  webOrigin: process.env.EXPO_PUBLIC_WEB_ORIGIN,
});

const lifecycle: Lifecycle = {
  onForeground(cb) {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') cb();
    });
    return () => sub.remove();
  },
  onBackground(cb) {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') cb();
    });
    return () => sub.remove();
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

/** Built on first use, so solo play never loads Supabase. */
export function getBattleRuntime(): BattleRuntime | null {
  if (!battleConfig.available) return null;
  if (runtime) return runtime;
  const config = battleConfig;
  const supabase = createSupabase(config.supabaseUrl, config.anonKey, AsyncStorage, false);
  // Refresh tokens only while the app is in the foreground (Supabase guidance for React Native).
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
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

/** Online check without NetInfo: a quick request to the battle function. */
export async function checkOnline(): Promise<boolean> {
  if (!battleConfig.available) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4_000);
    const res = await fetch(`${battleConfig.supabaseUrl}/auth/v1/health`, {
      headers: { apikey: battleConfig.anonKey },
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.status < 500;
  } catch {
    return false;
  }
}
