import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AccountUser, Accounts, Caller, ConvertResult, HistoryInput, HistoryRow, Stats } from './ports.ts';

const NO_SESSION = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

/** `Accounts` backed by Supabase Auth (admin + user-scoped clients) and the account tables. */
export class SupabaseAccounts implements Accounts {
  constructor(
    private readonly admin: SupabaseClient,
    private readonly supabaseUrl: string,
    private readonly anonKey: string,
  ) {}

  private anon(token?: string): SupabaseClient {
    return createClient(this.supabaseUrl, this.anonKey, {
      ...NO_SESSION,
      ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
    });
  }

  async getUser(uid: string): Promise<AccountUser | null> {
    const { data, error } = await this.admin.auth.admin.getUserById(uid);
    if (error || !data.user) return null;
    const u = data.user;
    const isAnonymous = u.is_anonymous ?? false;
    return { id: u.id, email: u.email || null, isAnonymous, emailConfirmed: !isAnonymous && Boolean(u.email_confirmed_at) };
  }

  async convertGuest(caller: Caller, email: string, password: string, redirectTo: string): Promise<ConvertResult> {
    // Acts as the caller (their own token) so Auth keeps the uid and sends the confirm email.
    const res = await fetch(`${this.supabaseUrl}/auth/v1/user?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: 'PUT',
      headers: { apikey: this.anonKey, authorization: `Bearer ${caller.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) return 'ok';
    const body = (await res.json().catch(() => ({}))) as { error_code?: string; code?: string };
    const code = body.error_code ?? body.code ?? '';
    if (code === 'email_exists' || code === 'user_already_exists') return 'EMAIL_TAKEN';
    if (code === 'weak_password' || code === 'same_password') return 'WEAK_PASSWORD';
    if (code === 'email_address_invalid' || code === 'validation_failed') return 'BAD_EMAIL';
    throw new Error(`convertGuest failed: ${res.status} ${code}`);
  }

  async sendPasswordReset(email: string, redirectTo: string): Promise<void> {
    await this.anon().auth.resetPasswordForEmail(email, { redirectTo });
  }

  async isConfirmedAccountEmail(email: string): Promise<boolean> {
    const { data, error } = await this.admin.rpc('is_confirmed_account_email', { p_email: email });
    if (error) throw error;
    return data === true;
  }

  async checkPassword(email: string, password: string): Promise<boolean> {
    const client = this.anon();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data.session) return false;
    await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
    return true;
  }

  async deleteUser(uid: string): Promise<void> {
    const { error } = await this.admin.auth.admin.deleteUser(uid);
    if (error) throw error;
  }

  async getNickname(uid: string): Promise<string | null> {
    const { data, error } = await this.admin.from('profiles').select('nickname').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    return (data as { nickname: string } | null)?.nickname ?? null;
  }

  async setNickname(uid: string, nickname: string): Promise<void> {
    const { error } = await this.admin
      .from('profiles')
      .upsert({ user_id: uid, nickname, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) throw error;
  }

  async getStats(uid: string): Promise<Stats> {
    const { data, error } = await this.admin.from('player_stats').select('played, wins, losses, ties').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    return (data as Stats | null) ?? { played: 0, wins: 0, losses: 0, ties: 0 };
  }

  async getHistory(uid: string, limit: number): Promise<HistoryRow[]> {
    const { data, error } = await this.admin
      .from('battle_history')
      .select('opponent_nickname, opponent_kind, my_score, opponent_score, result, reason, region, difficulty, ended_at')
      .eq('user_id', uid)
      .order('ended_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      opponentNickname: r['opponent_nickname'] as string,
      opponentKind: r['opponent_kind'] as HistoryRow['opponentKind'],
      myScore: r['my_score'] as number,
      opponentScore: r['opponent_score'] as number,
      result: r['result'] as HistoryRow['result'],
      reason: r['reason'] as HistoryRow['reason'],
      region: r['region'] as string,
      difficulty: r['difficulty'] as string,
      endedAt: r['ended_at'] as string,
    }));
  }

  async recordResult(input: HistoryInput): Promise<void> {
    const { error } = await this.admin.rpc('record_battle_result', {
      p_user_id: input.userId,
      p_opponent_nickname: input.opponentNickname,
      p_opponent_kind: input.opponentKind,
      p_my_score: input.myScore,
      p_opponent_score: input.opponentScore,
      p_result: input.result,
      p_reason: input.reason,
      p_region: input.region,
      p_difficulty: input.difficulty,
    });
    if (error) throw error;
  }
}
