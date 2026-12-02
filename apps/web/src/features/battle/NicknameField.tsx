'use client';

import { validateNickname } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useId } from 'react';
import styles from './battle.module.css';

export function NicknameField({ value, onChange, touched }: { value: string; onChange: (v: string) => void; touched: boolean }) {
  const id = useId();
  const errorId = useId();
  const result = validateNickname(value);
  const error = !result.ok && (touched || value.length > 0) ? messages.nickname[result.reason] : null;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {messages.ui.nameLabel}
      </label>
      <input
        id={id}
        className={styles.input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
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
  );
}
