'use client';

import { DEFAULT_SETTINGS, validateNickname, type Profile, type RoundSettings } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { DifficultyToggle, RegionPicker, RelaxedSwitch } from '../features/solo/components/SettingsPickers';
import { useSolo } from '../features/solo/RoundProvider';
import styles from '../features/solo/solo.module.css';

export default function StartScreen() {
  const { profile, profileLoaded } = useSolo();
  if (!profileLoaded) return <main className={styles.screen} aria-busy="true" />;
  return <StartForm initial={profile} />;
}

/** Prefilled with the one remembered nickname and last settings (FR-002). */
function StartForm({ initial }: { initial: Profile | null }) {
  const router = useRouter();
  const { play } = useSolo();
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [touched, setTouched] = useState(false);
  const [settings, setSettings] = useState<RoundSettings>(initial?.settings ?? DEFAULT_SETTINGS);
  const inputId = useId();
  const errorId = useId();

  const result = validateNickname(nickname);
  const error = !result.ok && (touched || nickname.length > 0) ? messages.nickname[result.reason] : null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!result.ok) return;
    play(result.value, settings);
    router.push('/play');
  };

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>🚩 {messages.ui.appName}</h1>
      <form onSubmit={onSubmit} className={styles.stage} style={{ alignItems: "stretch" }} noValidate>
        <div className={styles.field} style={{ width: '100%' }}>
          <label htmlFor={inputId} className={styles.label}>
            {messages.ui.nameLabel}
          </label>
          <input
            id={inputId}
            className={styles.input}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={messages.ui.namePlaceholder}
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            maxLength={24}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          {error ? (
            <p id={errorId} className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <RegionPicker value={settings.region} onChange={(region) => setSettings((s) => ({ ...s, region }))} />
        <DifficultyToggle
          value={settings.difficulty}
          onChange={(difficulty) => setSettings((s) => ({ ...s, difficulty }))}
        />
        <RelaxedSwitch value={settings.relaxed} onChange={(relaxed) => setSettings((s) => ({ ...s, relaxed }))} />
        <button type="submit" className={styles.primary} disabled={!result.ok} style={{ width: '100%' }}>
          {messages.ui.play}
        </button>
      </form>
    </main>
  );
}
