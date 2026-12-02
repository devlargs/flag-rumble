'use client';

import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, normalizeRoomCode, validateNickname } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { errorText } from './errors';
import { NicknameField } from './NicknameField';
import { useDefaultNickname } from './nickname';
import { useBattle } from './useBattle';
import styles from './battle.module.css';

/** Keeps only allowed characters: look-alikes (I, L, O, 0, 1) are rejected as you type. */
export function cleanCode(raw: string): string {
  return raw
    .toUpperCase()
    .split('')
    .filter((c) => ROOM_CODE_ALPHABET.includes(c))
    .join('')
    .slice(0, ROOM_CODE_LENGTH);
}

/** Join by code; `/join/<CODE>` pre-fills it so it's one tap (FR-002a). */
export function JoinScreen({ initialCode = '' }: { initialCode?: string }) {
  const { runtime, state } = useBattle();
  const router = useRouter();
  const defaultName = useDefaultNickname(runtime);
  const [code, setCode] = useState(cleanCode(initialCode));
  const [typed, setNickname] = useState<string | null>(null);
  const nickname = typed ?? defaultName ?? '';
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const codeId = useId();
  const hintId = useId();

  const ready = normalizeRoomCode(code) !== null && validateNickname(nickname).ok;
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!runtime || !ready) return;
    setBusy(true);
    const ok = await runtime.store.joinRoom(code, nickname);
    setBusy(false);
    const roomId = runtime.store.getState().roomId;
    if (ok && roomId) router.push(`/battle/${roomId}`);
  };

  // Render once the saved name is known (also avoids typing before the page is interactive).
  if (defaultName === null) return <main className={styles.screen} aria-busy="true" />;

  return (
    <main className={`${styles.screen} ${styles.narrow}`}>
      <h1 className={styles.title}>{messages.battle.join.title}</h1>
      <form className={styles.card} onSubmit={onSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor={codeId} className={styles.label}>
            {messages.battle.join.codeLabel}
          </label>
          <div className={styles.codeWrap}>
            <input
              id={codeId}
              className={styles.input}
              value={code}
              onChange={(e) => setCode(cleanCode(e.target.value))}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-describedby={hintId}
              style={{ letterSpacing: '0.4em', fontFamily: 'var(--font-display)', textTransform: 'uppercase' }}
            />
          </div>
          <div className={styles.codeBoxes} aria-hidden="true">
            {Array.from({ length: ROOM_CODE_LENGTH }, (_, i) => (
              <span key={i} className={styles.codeBox} data-filled={i < code.length}>
                {code[i] ?? ''}
              </span>
            ))}
          </div>
          <p id={hintId} className={styles.hint}>
            {messages.battle.join.codeHint}
          </p>
        </div>
        <NicknameField value={nickname} onChange={setNickname} touched={touched} />
        {state.error ? (
          <p className={styles.error} role="alert">
            <span aria-hidden="true">⚠️ </span>
            {errorText(state.error)}
          </p>
        ) : null}
        <button type="submit" className={styles.primary} disabled={!ready || busy} aria-busy={busy}>
          {messages.battle.join.join}
        </button>
      </form>
    </main>
  );
}
