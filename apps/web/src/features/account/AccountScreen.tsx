'use client';

import type { MeReply } from '@flag-rumble/battle-client';
import { validateNickname } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { errorText } from '../battle/errors';
import { NicknameField } from '../battle/NicknameField';
import { useBattle, useCurrentUser } from '../battle/useBattle';
import styles from '../battle/battle.module.css';

type Tab = 'login' | 'signup';

/** Optional accounts (FR-001b, FR-036–FR-040). Guests can always keep playing. */
export function AccountScreen() {
  const { runtime } = useBattle();
  const { user, loading, reload } = useCurrentUser(runtime);
  const [me, setMe] = useState<MeReply | null>(null);
  const [meVersion, setMeVersion] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const loadMe = useCallback(() => setMeVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    void runtime?.auth.loadMe().then((m) => {
      if (alive) setMe(m);
    });
    return () => {
      alive = false;
    };
  }, [runtime, user?.uid, user?.kind, meVersion]);

  if (!runtime || loading) return <main className={styles.screen} aria-busy="true" />;

  const isAccount = user?.kind === 'account';
  return (
    <main className={`${styles.screen} ${styles.narrow}`}>
      <h1 className={styles.title}>{messages.account.title}</h1>
      {notice ? (
        <div className={styles.notice} role="status">
          <p>{notice}</p>
        </div>
      ) : null}
      <ConfirmBanner pendingEmail={user?.pendingEmail ?? null} onResend={(email) => runtime.auth.resendConfirmation(email)} />
      {isAccount && me?.kind === 'account' ? (
        <LoggedIn
          me={me}
          onNickname={async (nickname) => {
            const res = await runtime.api.setNickname(nickname);
            if (res.ok) loadMe();
            return res.ok ? null : res.code;
          }}
          onLogOut={async () => {
            await runtime.auth.logOut();
            reload();
          }}
          onDelete={async (password) => {
            const res = await runtime.auth.deleteAccount(password);
            if (res.ok) {
              setNotice(messages.account.deleted);
              reload();
              return null;
            }
            return res.code;
          }}
        />
      ) : (
        <LoggedOut
          onLogIn={async (email, password) => {
            const res = await runtime.auth.logIn(email, password);
            if (res.ok) reload();
            return res.ok ? null : res.code;
          }}
          onSignUp={async (input) => {
            const res = await runtime.auth.signUp(input);
            if (res.ok) reload();
            return res.ok ? null : res.code;
          }}
          onForgot={async (email) => {
            await runtime.auth.requestPasswordReset(email);
            setNotice(messages.account.resetSent);
          }}
        />
      )}
    </main>
  );
}

/** FR-001d: shown until the email is confirmed. */
export function ConfirmBanner({ pendingEmail, onResend }: { pendingEmail: string | null; onResend: (email: string) => Promise<unknown> }) {
  const [sent, setSent] = useState(false);
  if (!pendingEmail) return null;
  return (
    <div className={styles.notice} role="status">
      <span className={styles.noticeIcon} aria-hidden="true">
        ✉️
      </span>
      <p style={{ flex: 1 }}>{sent ? messages.account.confirm.sent : messages.account.confirm.banner}</p>
      <button
        type="button"
        className={styles.secondary}
        disabled={sent}
        onClick={async () => {
          await onResend(pendingEmail);
          setSent(true);
        }}
      >
        {messages.account.confirm.sendAgain}
      </button>
    </div>
  );
}

export function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <input
        id={id}
        className={styles.input}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
      />
      <label className={styles.checkbox}>
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        {messages.account.showPassword}
      </label>
    </>
  );
}

function LoggedOut({
  onLogIn,
  onSignUp,
  onForgot,
}: {
  onLogIn: (email: string, password: string) => Promise<string | null>;
  onSignUp: (input: { email: string; password: string; nickname: string; over13: boolean }) => Promise<string | null>;
  onForgot: (email: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<Tab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [over13, setOver13] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailId = useId();
  const passwordId = useId();

  const canSignUp = over13 && email.includes('@') && password.length >= 8 && validateNickname(nickname).ok;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(tab === 'login' ? await onLogIn(email, password) : await onSignUp({ email, password, nickname, over13 }));
    setBusy(false);
  };

  return (
    <section className={styles.card}>
      <p className={styles.hint}>{messages.account.optional}</p>
      <div className={styles.tabs} role="tablist">
        <button type="button" role="tab" className={styles.tab} aria-selected={tab === 'login'} onClick={() => setTab('login')}>
          {messages.account.logIn}
        </button>
        <button type="button" role="tab" className={styles.tab} aria-selected={tab === 'signup'} onClick={() => setTab('signup')}>
          {messages.account.makeAccount}
        </button>
      </div>
      <form onSubmit={submit} className={styles.field} noValidate>
        {tab === 'signup' ? <p className={styles.seatName}>{messages.account.signup.over13}</p> : null}
        <label htmlFor={emailId} className={styles.label}>
          {messages.account.email}
        </label>
        <input id={emailId} className={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <label htmlFor={passwordId} className={styles.label}>
          {messages.account.password}
        </label>
        <PasswordInput id={passwordId} value={password} onChange={setPassword} autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
        {tab === 'signup' ? (
          <>
            <NicknameField value={nickname} onChange={setNickname} touched={false} />
            <label className={styles.checkbox}>
              <input type="checkbox" checked={over13} onChange={(e) => setOver13(e.target.checked)} />
              {messages.account.signup.over13Box}
            </label>
          </>
        ) : null}
        {error ? (
          <p className={styles.error} role="alert">
            {errorText(error)}
          </p>
        ) : null}
        <button type="submit" className={styles.primary} disabled={busy || (tab === 'signup' ? !canSignUp : !email || !password)}>
          {tab === 'login' ? messages.account.logIn : messages.account.signup.create}
        </button>
        {tab === 'login' ? (
          <button type="button" className={styles.secondary} disabled={!email.includes('@')} onClick={() => void onForgot(email)}>
            {messages.account.forgot}
          </button>
        ) : (
          <Link href="/" className={styles.secondary}>
            {messages.account.signup.playAsGuest}
          </Link>
        )}
      </form>
    </section>
  );
}

function LoggedIn({
  me,
  onNickname,
  onLogOut,
  onDelete,
}: {
  me: Extract<MeReply, { kind: 'account' }>;
  onNickname: (nickname: string) => Promise<string | null>;
  onLogOut: () => Promise<void>;
  onDelete: (password: string) => Promise<string | null>;
}) {
  const [nickname, setNickname] = useState(me.nickname ?? '');
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const passwordId = useId();
  const tiles = [
    { label: messages.account.stats.played, value: me.stats.played, icon: '🎮' },
    { label: messages.account.stats.wins, value: me.stats.wins, icon: '🏆' },
    { label: messages.account.stats.losses, value: me.stats.losses, icon: '🌱' },
    { label: messages.account.stats.ties, value: me.stats.ties, icon: '🤝' },
  ];
  const resultWord = { win: messages.account.history.win, loss: messages.account.history.loss, tie: messages.account.history.tie };
  const resultIcon = { win: '🏆', loss: '🌱', tie: '🤝' };

  return (
    <>
      <section className={styles.card}>
        <p className={styles.hint}>{me.email}</p>
        <form
          className={styles.row}
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await onNickname(nickname);
            setSaved(err === null);
          }}
        >
          <div style={{ flex: 1 }}>
            <NicknameField value={nickname} onChange={(v) => (setNickname(v), setSaved(false))} touched={false} />
          </div>
          <button type="submit" className={styles.secondary} disabled={!validateNickname(nickname).ok}>
            {saved ? '✓' : messages.account.saveNickname}
          </button>
        </form>
      </section>
      <section className={styles.tiles}>
        {tiles.map((t) => (
          <div key={t.label} className={styles.tile}>
            <span aria-hidden="true">{t.icon}</span>
            <span className={styles.big}>{t.value}</span>
            <span>{t.label}</span>
          </div>
        ))}
      </section>
      <section className={styles.card}>
        <h2 className={styles.label}>{messages.account.history.title}</h2>
        {me.history.length === 0 ? (
          <p className={styles.hint}>{messages.account.history.empty}</p>
        ) : (
          <ul className={styles.history}>
            {me.history.map((h, i) => (
              <li key={`${h.endedAt}-${i}`}>
                <span>{format(messages.account.history.vs, { name: h.opponentNickname })}</span>
                <span>
                  {h.myScore} – {h.opponentScore}
                </span>
                <span>
                  <span aria-hidden="true">{resultIcon[h.result]} </span>
                  {resultWord[h.result]}
                </span>
                <span className={styles.hint}>{new Date(h.endedAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className={styles.row}>
        <button type="button" className={styles.secondary} onClick={() => void onLogOut()}>
          {messages.account.logOut}
        </button>
        <button type="button" className={styles.danger} onClick={() => setDeleting(true)}>
          {messages.account.delete.button}
        </button>
      </div>
      {deleting ? (
        <div className={styles.backdrop} role="presentation" onClick={() => setDeleting(false)}>
          <form
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-label={messages.account.delete.button}
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              setError(await onDelete(password));
            }}
          >
            <p>{messages.account.delete.explain}</p>
            <label htmlFor={passwordId} className={styles.label}>
              {messages.account.password}
            </label>
            <PasswordInput id={passwordId} value={password} onChange={setPassword} autoComplete="current-password" />
            {error ? (
              <p className={styles.error} role="alert">
                {errorText(error)}
              </p>
            ) : null}
            <div className={styles.row}>
              <button type="submit" className={styles.danger} disabled={!password}>
                {messages.account.delete.confirm}
              </button>
              <button type="button" className={styles.primary} onClick={() => setDeleting(false)} autoFocus>
                {messages.account.delete.cancel}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
