'use client';

import { MIN_PASSWORD } from '@flag-rumble/battle-client';
import { messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { useId, useState, type FormEvent } from 'react';
import { errorText } from '../battle/errors';
import { useBattle, useCurrentUser } from '../battle/useBattle';
import styles from '../battle/battle.module.css';
import { PasswordInput } from './AccountScreen';

/**
 * Landing page for the password reset email (R20). The Supabase client picks the
 * recovery session up from the URL (`detectSessionInUrl`), so the player is signed in
 * to their account here and can choose a new password.
 */
export function ResetPasswordScreen() {
  const { runtime } = useBattle();
  const { user, loading } = useCurrentUser(runtime);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const passwordId = useId();

  if (!runtime || loading) return <main className={`${styles.screen} ${styles.narrow}`} aria-busy="true" />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await runtime.auth.updatePassword(password);
    setBusy(false);
    if (res.ok) setDone(true);
    else setError(res.code);
  };

  return (
    <main className={`${styles.screen} ${styles.narrow}`}>
      <h1 className={styles.title}>{messages.account.reset.title}</h1>
      {done ? (
        <>
          <div className={styles.notice} role="status">
            <span className={styles.noticeIcon} aria-hidden="true">
              ✅
            </span>
            <p>{messages.account.reset.done}</p>
          </div>
          <div className={styles.row}>
            <Link href="/battle" className={styles.primary}>
              {messages.battle.home.create}
            </Link>
            <Link href="/account" className={styles.secondary}>
              {messages.account.title}
            </Link>
          </div>
        </>
      ) : user?.kind !== 'account' ? (
        <>
          <div className={styles.notice} role="status">
            <span className={styles.noticeIcon} aria-hidden="true">
              ⏰
            </span>
            <p>{messages.account.reset.expired}</p>
          </div>
          <Link href="/account" className={styles.primary}>
            {messages.account.reset.getNewLink}
          </Link>
        </>
      ) : (
        <section className={styles.card}>
          {user.email ? <p className={styles.hint}>{user.email}</p> : null}
          <form onSubmit={submit} className={styles.field} noValidate>
            <label htmlFor={passwordId} className={styles.label}>
              {messages.account.reset.newPassword}
            </label>
            <PasswordInput id={passwordId} value={password} onChange={(v) => (setPassword(v), setError(null))} autoComplete="new-password" />
            <p className={styles.hint}>{messages.account.signup.weakPassword}</p>
            {error ? (
              <p className={styles.error} role="alert">
                {errorText(error)}
              </p>
            ) : null}
            <button type="submit" className={styles.primary} disabled={busy || password.length < MIN_PASSWORD}>
              {messages.account.reset.save}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
