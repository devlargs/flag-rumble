import type { SupabaseClient } from '@supabase/supabase-js';
import { createAuth, passwordUpdateCode, readAuthRedirect, toCurrentUser } from '../auth';
import type { BattleApi } from '../api';
import { resolveConfig, shareUrl } from '../config';
import { createApi } from '../api';

describe('toCurrentUser', () => {
  it('maps anonymous, pending and confirmed users', () => {
    expect(toCurrentUser({ id: 'a', is_anonymous: true })).toEqual({ uid: 'a', kind: 'guest', email: null, pendingEmail: null, emailConfirmed: false });
    expect(toCurrentUser({ id: 'b', is_anonymous: true, new_email: 'b@x.com' }).pendingEmail).toBe('b@x.com');
    expect(toCurrentUser({ id: 'c', is_anonymous: false, email: 'c@x.com', email_confirmed_at: '2026-01-01' })).toMatchObject({
      kind: 'account',
      emailConfirmed: true,
    });
  });
});

describe('config', () => {
  it('is unavailable without Supabase settings', () => {
    expect(resolveConfig({ supabaseUrl: '', anonKey: 'k' }).available).toBe(false);
    expect(resolveConfig({ supabaseUrl: 'https://p.supabase.co/', anonKey: 'k', webOrigin: 'https://site/' })).toEqual({
      available: true,
      supabaseUrl: 'https://p.supabase.co',
      anonKey: 'k',
      webOrigin: 'https://site',
      functionsUrl: 'https://p.supabase.co/functions/v1/battle',
    });
    expect(shareUrl('https://site/', 'ABC234')).toBe('https://site/join/ABC234');
  });
});

describe('api', () => {
  const base = { functionsUrl: 'https://f/battle', anonKey: 'anon', getToken: async () => 'tok' };

  it('sends the token and parses success', async () => {
    const seen: { url: string; init: RequestInit }[] = [];
    const api = createApi({
      ...base,
      fetch: (async (url: string, init: RequestInit) => {
        seen.push({ url, init });
        return new Response(JSON.stringify({ snapshot: { v: 1 }, role: 'guest' }), { status: 200 });
      }) as unknown as typeof fetch,
    });
    const res = await api.joinRoom('ABC234', 'Mia');
    expect(res).toEqual({ ok: true, data: { snapshot: { v: 1 }, role: 'guest' } });
    expect(seen[0]!.url).toBe('https://f/battle/rooms/join');
    expect((seen[0]!.init.headers as Record<string, string>)['authorization']).toBe('Bearer tok');
  });

  it('maps error envelopes, 5xx and network failures', async () => {
    const respond = (status: number, body: unknown) =>
      createApi({ ...base, fetch: (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch });
    expect(await respond(409, { error: { code: 'ROOM_FULL' } }).joinRoom('A', 'B')).toEqual({ ok: false, code: 'ROOM_FULL', status: 409 });
    expect(await respond(502, {}).getRoom('r')).toEqual({ ok: false, code: 'OFFLINE', status: 502 });
    const down = createApi({ ...base, fetch: (async () => { throw new TypeError('network'); }) as unknown as typeof fetch });
    expect(await down.sync()).toEqual({ ok: false, code: 'OFFLINE', status: 0 });
    const empty = createApi({ ...base, fetch: (async () => new Response(null, { status: 204 })) as unknown as typeof fetch });
    expect(await empty.deleteMe('pw')).toEqual({ ok: true, data: null });
  });
});

describe('password reset (R20)', () => {
  it('reads tokens and errors from a reset-email redirect', () => {
    expect(readAuthRedirect('https://site/account/reset#access_token=a&refresh_token=r&type=recovery&expires_in=3600')).toEqual({
      kind: 'session',
      accessToken: 'a',
      refreshToken: 'r',
      type: 'recovery',
    });
    expect(readAuthRedirect('https://site/account/reset#error=access_denied&error_code=otp_expired')).toEqual({ kind: 'error', code: 'otp_expired' });
    expect(readAuthRedirect('https://site/account/reset?error=access_denied')).toEqual({ kind: 'error', code: 'access_denied' });
    expect(readAuthRedirect('https://site/account/reset')).toEqual({ kind: 'none' });
    expect(readAuthRedirect('flagrumble://account/reset?x=1#access_token=a')).toEqual({ kind: 'none' });
  });

  it('maps password update errors to friendly codes', () => {
    expect(passwordUpdateCode({ code: 'same_password', status: 422 })).toBe('SAME_PASSWORD');
    expect(passwordUpdateCode({ code: 'weak_password', status: 422 })).toBe('WEAK_PASSWORD');
    expect(passwordUpdateCode({ name: 'AuthSessionMissingError', status: 400 })).toBe('RESET_EXPIRED');
    expect(passwordUpdateCode({ status: 401 })).toBe('RESET_EXPIRED');
    expect(passwordUpdateCode({ status: 0, name: 'AuthRetryableFetchError' })).toBe('OFFLINE');
  });

  function fakeSupabase(user: { id: string; is_anonymous: boolean } | null, updateError: unknown = null, setSessionError: unknown = null) {
    const calls: { setSession: unknown[]; updateUser: unknown[] } = { setSession: [], updateUser: [] };
    const supabase = {
      auth: {
        getUser: async () => ({ data: { user } }),
        setSession: async (s: unknown) => (calls.setSession.push(s), { error: setSessionError }),
        updateUser: async (u: unknown) => (calls.updateUser.push(u), { error: updateError }),
      },
    } as unknown as SupabaseClient;
    return { auth: createAuth(supabase, {} as BattleApi, { confirmed: 'https://site/account/confirmed' }), calls };
  }

  it('starts a recovery session from a mobile link', async () => {
    const { auth, calls } = fakeSupabase(null);
    expect(await auth.recoverFromUrl('https://site/account/reset#access_token=a&refresh_token=r&type=recovery')).toEqual({ ok: true });
    expect(calls.setSession).toEqual([{ access_token: 'a', refresh_token: 'r' }]);
    expect(await auth.recoverFromUrl('https://site/account/reset#error_code=otp_expired')).toEqual({ ok: false, code: 'RESET_EXPIRED' });
    expect(await auth.recoverFromUrl('https://site/account/reset')).toEqual({ ok: false, code: 'NO_LINK' });
    const bad = fakeSupabase(null, null, { message: 'expired' });
    expect(await bad.auth.recoverFromUrl('https://site/account/reset#access_token=a&refresh_token=r')).toEqual({ ok: false, code: 'RESET_EXPIRED' });
  });

  it('updates the password only for a signed-in account', async () => {
    const account = fakeSupabase({ id: 'u', is_anonymous: false });
    expect(await account.auth.updatePassword('short')).toEqual({ ok: false, code: 'WEAK_PASSWORD' });
    expect(await account.auth.updatePassword('a-new-password')).toEqual({ ok: true });
    expect(account.calls.updateUser).toEqual([{ password: 'a-new-password' }]);

    const guest = fakeSupabase({ id: 'g', is_anonymous: true });
    expect(await guest.auth.updatePassword('a-new-password')).toEqual({ ok: false, code: 'RESET_EXPIRED' });
    expect(guest.calls.updateUser).toEqual([]);

    const same = fakeSupabase({ id: 'u', is_anonymous: false }, { code: 'same_password', status: 422 });
    expect(await same.auth.updatePassword('a-new-password')).toEqual({ ok: false, code: 'SAME_PASSWORD' });
  });
});
