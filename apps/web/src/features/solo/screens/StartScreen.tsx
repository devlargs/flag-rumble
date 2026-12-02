import { DEFAULT_SETTINGS, validateNickname, type Profile, type RoundSettings } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { useId, useState, type FormEvent } from 'react';
import { HomeConfirmBanner } from '../../account/HomeConfirmBanner';
import { FlagStack } from '../components/FlagStack';
import { DifficultyToggle, RegionPicker, RelaxedSwitch } from '../components/SettingsPickers';
import { useSolo } from '../RoundProvider';
import styles from '../solo.module.css';

export function StartScreen() {
  const { profile, profileLoaded } = useSolo();
  if (!profileLoaded) return <main className={styles.screen} aria-busy="true" />;
  return <StartForm initial={profile} />;
}

/** Split layout: words + setup card on one side, tilted flags + mascot on the other. */
function StartForm({ initial }: { initial: Profile | null }) {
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
  };

  return (
    <main className={`${styles.screen} ${styles.start}`}>
      <div className={styles.startArt}>
        <FlagStack />
      </div>

      <div className={styles.startCopy}>
        <h1 className={styles.display}>{messages.ui.headline}</h1>
        <p className={styles.lede}>{messages.ui.tagline}</p>

        <HomeConfirmBanner />

        <form onSubmit={onSubmit} className={styles.setup} noValidate>
          <div className={styles.field}>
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
          <button type="submit" className={`${styles.push} ${styles.pushWide}`} disabled={!result.ok}>
            {messages.ui.play}
          </button>
        </form>

        <nav className={styles.battleEntries} aria-label={messages.battle.home.create}>
          <Link href="/battle" className={`${styles.push} ${styles.pushBattle}`}>
            <span aria-hidden="true">⚔️</span> {messages.battle.home.create}
          </Link>
          <Link href="/join" className={styles.soft}>
            {messages.battle.home.join}
          </Link>
          <Link href="/account" className={styles.soft}>
            {messages.battle.home.account}
          </Link>
        </nav>
      </div>

      <footer className={styles.footLine}>
        <span>{messages.ui.footer}</span>
        <span>{messages.ui.flagCredit}</span>
      </footer>
    </main>
  );
}
