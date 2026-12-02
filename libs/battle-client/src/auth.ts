import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { BattleApi, MeReply } from './api';
import type { KeyValueStorage } from './ports';

export interface CurrentUser {
  readonly uid: string;
  readonly kind: 'guest' | 'account';
  readonly email: string | null;
  /** Email waiting for confirmation (guest who signed up, FR-001d). */
  readonly pendingEmail: string | null;
  readonly emailConfirmed: boolean;
}

export function createSupabase(url: string, anonKey: string, storage: KeyValueStorage, detectSessionInUrl = false): SupabaseClient {
  return createClient(url, anonKey, {
    auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl, storageKey: 'flag-rumble-auth' },
  });
}

type AuthUser = { id: string; is_anonymous?: boolean; email?: string | null; new_email?: string | null; email_confirmed_at?: string | null };

export function toCurrentUser(u: AuthUser): CurrentUser {
  const isAnon = u.is_anonymous ?? false;
  return {
    uid: u.id,
    kind: isAnon ? 'guest' : 'account',
    email: u.email || null,
    pendingEmail: u.new_email || null,
    emailConfirmed: !isAnon && Boolean(u.email_confirmed_at),
  };
}

export type AuthResult = { ok: true } | { ok: false; code: string };

/** Minimum password length, same as sign-up (supabase/functions/battle/account.ts). */
export const MIN_PASSWORD = 8;

export type AuthRedirect =
  | { kind: 'session'; accessToken: string; refreshToken: string; type: string | null }
  | { kind: 'error'; code: string }
  | { kind: 'none' };

/**
 * Reads the tokens Supabase puts on an email-link redirect, e.g. the password reset
 * link: `https://site/account/reset#access_token=…&refresh_token=…&type=recovery`.
 * Errors (expired or used link) come back as `#error=…&error_code=otp_expired`.
 */
export function readAuthRedirect(url: string): AuthRedirect {
  const hashAt = url.indexOf('#');
  const queryAt = url.indexOf('?');
  const params = new URLSearchParams();
  const add = (part: string) => new URLSearchParams(part).forEach((v, k) => params.set(k, v));
  if (queryAt >= 0) add(url.slice(queryAt + 1, hashAt > queryAt ? hashAt : undefined));
  if (hashAt >= 0) add(url.slice(hashAt + 1));
  const error = params.get('error_code') ?? params.get('error');
  if (error) return { kind: 'error', code: error };
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) return { kind: 'session', accessToken, refreshToken, type: params.get('type') };
  return { kind: 'none' };
}

type AuthErrorLike = { code?: string | undefined; status?: number | undefined; name?: string | undefined } | null;

/** Friendly code for a failed `updateUser({ password })`. */
export function passwordUpdateCode(error: AuthErrorLike): string {
  if (!error) return 'OFFLINE';
  if (error.code === 'same_password') return 'SAME_PASSWORD';
  if (error.code === 'weak_password') return 'WEAK_PASSWORD';
  if (error.name === 'AuthSessionMissingError' || error.code === 'session_not_found' || error.code === 'session_expired' || error.status === 401 || error.status === 403) {
    return 'RESET_EXPIRED';
  }
  if (error.status === 422) return 'WEAK_PASSWORD';
  return 'OFFLINE';
}

/** Session handling (R5/R6/R19). Every player always has a session: guests are anonymous users. */
export function createAuth(supabase: SupabaseClient, api: BattleApi, redirects: { confirmed: string }) {
  async function ensureSession(): Promise<string | null> {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session.access_token;
    const { data: anon, error } = await supabase.auth.signInAnonymously();
    if (error) return null;
    return anon.session?.access_token ?? null;
  }

  async function currentUser(): Promise<CurrentUser | null> {
    const { data } = await supabase.auth.getUser();
    return data.user ? toCurrentUser(data.user) : null;
  }

  return {
    supabase,
    ensureSession,
    currentUser,
    /** Access token for API calls (creates a guest session if needed). */
    getToken: ensureSession,
    onChange(cb: () => void): () => void {
      const { data } = supabase.auth.onAuthStateChange(() => cb());
      return () => data.subscription.unsubscribe();
    },
    async signUp(input: { email: string; password: string; nickname: string; over13: boolean }): Promise<AuthResult> {
      if (!input.over13) return { ok: false, code: 'AGE_NOT_CONFIRMED' };
      // Make sure there is a guest session to convert (keeps the uid; R19).
      const { data } = await supabase.auth.getUser();
      if (data.user && !data.user.is_anonymous) {
        await supabase.auth.signOut();
      }
      await ensureSession();
      const res = await api.signup(input);
      if (!res.ok) return { ok: false, code: res.code };
      await supabase.auth.refreshSession();
      return { ok: true };
    },
    async logIn(email: string, password: string): Promise<AuthResult> {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, code: error.code === 'email_not_confirmed' ? 'EMAIL_NOT_CONFIRMED' : 'WRONG_LOGIN' };
      return { ok: true };
    },
    /** Logging out returns to guest mode with a fresh anonymous session. */
    async logOut(): Promise<void> {
      await supabase.auth.signOut();
      await ensureSession();
    },
    async resendConfirmation(email: string): Promise<AuthResult> {
      const { error } = await supabase.auth.resend({ type: 'email_change', email, options: { emailRedirectTo: redirects.confirmed } });
      return error ? { ok: false, code: 'RESEND_FAILED' } : { ok: true };
    },
    async requestPasswordReset(email: string): Promise<AuthResult> {
      const res = await api.passwordReset(email);
      return res.ok ? { ok: true } : { ok: false, code: res.code };
    },
    /**
     * Mobile only: start the recovery session from a reset-email link. The web client
     * does this by itself (`detectSessionInUrl`).
     */
    async recoverFromUrl(url: string): Promise<AuthResult> {
      const link = readAuthRedirect(url);
      if (link.kind === 'error') return { ok: false, code: 'RESET_EXPIRED' };
      if (link.kind === 'none') return { ok: false, code: 'NO_LINK' };
      const { error } = await supabase.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
      return error ? { ok: false, code: 'RESET_EXPIRED' } : { ok: true };
    },
    /** Sets a new password for the signed-in account (after a reset link, R20). */
    async updatePassword(password: string): Promise<AuthResult> {
      if (password.length < MIN_PASSWORD) return { ok: false, code: 'WEAK_PASSWORD' };
      const { data } = await supabase.auth.getUser();
      if (!data.user || data.user.is_anonymous) return { ok: false, code: 'RESET_EXPIRED' };
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, code: passwordUpdateCode(error) } : { ok: true };
    },
    async deleteAccount(password: string): Promise<AuthResult> {
      const res = await api.deleteMe(password);
      if (!res.ok) return { ok: false, code: res.code };
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      await ensureSession();
      return { ok: true };
    },
    async loadMe(): Promise<MeReply | null> {
      const res = await api.me();
      return res.ok ? res.data : null;
    },
  };
}

export type BattleAuth = ReturnType<typeof createAuth>;
