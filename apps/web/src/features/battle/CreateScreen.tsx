'use client';

import { validateNickname } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorText } from './errors';
import { NicknameField } from './NicknameField';
import { useDefaultNickname } from './nickname';
import { useBattle } from './useBattle';
import styles from './battle.module.css';

/** "Battle a Friend": pick a name, get a room code (Story 1). */
export function CreateScreen() {
  const { runtime, state } = useBattle();
  const router = useRouter();
  const initial = useDefaultNickname(runtime);
  const [typed, setNickname] = useState<string | null>(null);
  const nickname = typed ?? initial ?? '';
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const valid = validateNickname(nickname).ok;
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!runtime || !valid) return;
    setBusy(true);
    const ok = await runtime.store.createRoom(nickname);
    setBusy(false);
    const roomId = runtime.store.getState().roomId;
    if (ok && roomId) router.push(`/battle/${roomId}`);
  };

  // Render once the saved name is known (also avoids typing before the page is interactive).
  if (initial === null) return <main className={styles.screen} aria-busy="true" />;

  return (
    <main className={`${styles.screen} ${styles.narrow}`}>
      <h1 className={styles.title}>{messages.battle.home.create}</h1>
      <form className={styles.card} onSubmit={onSubmit} noValidate>
        <NicknameField value={nickname} onChange={setNickname} touched={touched} />
        {state.error ? (
          <p className={styles.error} role="alert">
            {errorText(state.error)}
          </p>
        ) : null}
        <button type="submit" className={styles.primary} disabled={!valid || busy} aria-busy={busy}>
          {messages.battle.home.create}
        </button>
      </form>
    </main>
  );
}
