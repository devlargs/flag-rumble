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
    async updatePassword(password: string): Promise<AuthResult> {
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, code: 'WEAK_PASSWORD' } : { ok: true };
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
