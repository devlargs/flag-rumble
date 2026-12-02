// Supabase Edge Function `battle` (Deno). The only writer of battle state (research R1).
import { createClient } from '@supabase/supabase-js';
import { COUNTRIES } from '../_shared/game-core.js';
import { SupabaseAccounts } from './accounts.ts';
import { RealtimeBroadcaster } from './broadcast.ts';
import { route } from './handlers.ts';
import { corsHeaders } from './http.ts';
import type { Caller, Deps } from './ports.ts';
import { PostgresRepo } from './repo.ts';

const env = (name: string, fallback = ''): string => Deno.env.get(name) ?? fallback;

const SUPABASE_URL = env('SUPABASE_URL');
const SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY');
const ANON_KEY = env('SUPABASE_ANON_KEY');

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const deps: Deps = {
  repo: new PostgresRepo(admin),
  broadcaster: new RealtimeBroadcaster(SUPABASE_URL, SERVICE_KEY),
  accounts: new SupabaseAccounts(admin, SUPABASE_URL, ANON_KEY),
  countries: COUNTRIES,
  now: () => Date.now(),
  randomSeed: () => crypto.getRandomValues(new Uint32Array(1))[0] as number,
  randomId: () => crypto.randomUUID(),
  webOrigin: env('WEB_ORIGIN', 'http://localhost:3000').replace(/\/$/, ''),
  sweepSecret: env('SWEEP_SECRET'),
  nonceSecret: env('NONCE_SECRET', SERVICE_KEY),
  log: (msg, extra) => console.error(msg, extra ?? ''),
};

async function callerFrom(req: Request): Promise<Caller | null> {
  const header = req.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getClaims(token);
  const claims = data?.claims;
  if (error || !claims?.sub || claims.role !== 'authenticated') return null;
  return {
    uid: claims.sub,
    isAnonymous: claims.is_anonymous === true,
    email: typeof claims.email === 'string' && claims.email ? claims.email : null,
    token,
  };
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/(functions\/v1\/)?battle/, '') || '/';
  let body: unknown = null;
  if (req.method !== 'GET') body = await req.json().catch(() => null);
  try {
    const caller = path === '/sweep' ? null : await callerFrom(req);
    const reply = await route(deps, { method: req.method, path, body, header: (n) => req.headers.get(n) }, caller);
    if (reply.status === 204) return new Response(null, { status: 204, headers: cors });
    return Response.json(reply.body, { status: reply.status, headers: cors });
  } catch (err) {
    console.error('battle error', err);
    return Response.json({ error: { code: 'INTERNAL' } }, { status: 500, headers: cors });
  }
});
