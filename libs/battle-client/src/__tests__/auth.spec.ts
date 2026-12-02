import { toCurrentUser } from '../auth';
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
