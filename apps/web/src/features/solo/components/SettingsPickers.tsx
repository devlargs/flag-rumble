import { PLAYABLE_REGIONS, type Difficulty, type Region } from '@flag-rumble/flag-data';
import { messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

const REGION_ICONS: Record<Region, string> = {
  World: '🌍',
  Africa: '🦁',
  Americas: '🌎',
  Asia: '🐼',
  Europe: '🏰',
  Oceania: '🐨',
};

/** Six large icon + word buttons (FR-003). Selected state uses a thick border AND aria-pressed. */
export function RegionPicker({ value, onChange }: { value: Region; onChange: (r: Region) => void }) {
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>{messages.ui.regionLabel}</legend>
      <div className={styles.choiceGrid}>
        {PLAYABLE_REGIONS.map((region) => (
          <button
            key={region}
            type="button"
            className={styles.choice}
            aria-pressed={value === region}
            data-region={region}
            onClick={() => onChange(region)}
          >
            <span aria-hidden="true">{REGION_ICONS[region]}</span>
            {messages.regions[region]}
            {value === region ? <span className={styles.choiceHint}>✓</span> : null}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Easy = famous flags, Hard = all flags (FR-004). */
export function DifficultyToggle({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  const options: Array<{ id: Difficulty; label: string; hint: string; icon: string }> = [
    { id: 'easy', label: messages.ui.easy, hint: messages.ui.easyHint, icon: '🙂' },
    { id: 'hard', label: messages.ui.hard, hint: messages.ui.hardHint, icon: '💪' },
  ];
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>{messages.ui.difficultyLabel}</legend>
      <div className={styles.choiceGrid} style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={styles.choice}
            aria-pressed={value === o.id}
            data-difficulty={o.id}
            onClick={() => onChange(o.id)}
          >
            <span>
              <span aria-hidden="true">{o.icon}</span> {o.label} {value === o.id ? '✓' : ''}
            </span>
            <span className={styles.choiceHint}>{o.hint}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Sound effects on/off (stored with the local profile). */
export function SoundSwitch({ muted, onChange }: { muted: boolean; onChange: (muted: boolean) => void }) {
  return (
    <label className={styles.toggleRow}>
      <input type="checkbox" role="switch" checked={!muted} onChange={(e) => onChange(!e.target.checked)} />
      <span>
        <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span> {messages.ui.sound}
      </span>
    </label>
  );
}

/** "No timer" (FR-009a), off by default. */
export function RelaxedSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={styles.toggleRow}>
      <input type="checkbox" role="switch" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span aria-hidden="true">🐢</span> {messages.ui.relaxed}{' '}
        <span className={styles.choiceHint}>({messages.ui.relaxedHint})</span>
      </span>
    </label>
  );
}
