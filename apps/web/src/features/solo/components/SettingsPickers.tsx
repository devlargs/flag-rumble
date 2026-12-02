import { PLAYABLE_REGIONS, type Difficulty, type Region } from '@flag-rumble/flag-data';
import { messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

/** Six chunky choice buttons (FR-003). Selected = cyan border + ✓ + aria-pressed. */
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
            <span className={styles.choiceText}>{messages.regions[region]}</span>
            <span className={styles.choiceTick} aria-hidden="true">
              ✓
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Easy = famous flags, Hard = all flags (FR-004). */
export function DifficultyToggle({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  const options: Array<{ id: Difficulty; label: string; hint: string }> = [
    { id: 'easy', label: messages.ui.easy, hint: messages.ui.easyHint },
    { id: 'hard', label: messages.ui.hard, hint: messages.ui.hardHint },
  ];
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>{messages.ui.difficultyLabel}</legend>
      <div className={`${styles.choiceGrid} ${styles.choiceGridTwo}`}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={styles.choice}
            aria-pressed={value === o.id}
            data-difficulty={o.id}
            onClick={() => onChange(o.id)}
          >
            <span className={styles.choiceText}>{o.label}</span>
            <span className={styles.choiceHint}>{o.hint}</span>
            <span className={styles.choiceTick} aria-hidden="true">
              ✓
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={styles.switchRow}>
      <input
        type="checkbox"
        role="switch"
        className={styles.switch}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {label}
        {hint ? <span className={styles.choiceHint}> · {hint}</span> : null}
      </span>
    </label>
  );
}

/** Sound effects on/off (stored with the local profile). Lives in the top bar. */
export function SoundSwitch({ muted, onChange }: { muted: boolean; onChange: (muted: boolean) => void }) {
  return <Switch label={messages.ui.sound} checked={!muted} onChange={(on) => onChange(!on)} />;
}

/** "No timer" (FR-009a), off by default. */
export function RelaxedSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return <Switch label={messages.ui.relaxed} hint={messages.ui.relaxedHint} checked={value} onChange={onChange} />;
}
