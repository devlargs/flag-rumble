'use client';

import { friendRole, seatLabel, type BattleState } from '@flag-rumble/battle-client';
import type { SeatView } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useState } from 'react';
import type { BattleRuntime } from '../../platform/battle';
import { DifficultyToggle, RegionPicker } from '../solo/components/SettingsPickers';
import styles from './battle.module.css';

function spaced(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

export function SeatCard({ seat, label }: { seat: SeatView | null; label: string }) {
  if (!seat) {
    return (
      <div className={styles.seat}>
        <span className={styles.avatar} aria-hidden="true">
          ?
        </span>
        <span className={styles.seatName}>{messages.battle.wait.empty}</span>
      </div>
    );
  }
  const badge = seat.kind === 'account' ? messages.battle.wait.badgePlayer : messages.battle.wait.badgeGuest;
  return (
    <div className={styles.seat}>
      <span className={styles.avatar} aria-hidden="true">
        {seat.nickname.slice(0, 1).toUpperCase()}
      </span>
      <div>
        <div className={styles.seatName}>{label}</div>
        <span className={styles.badge}>
          <span aria-hidden="true">{seat.kind === 'account' ? '⭐' : '👤'}</span>
          {badge}
        </span>
      </div>
    </div>
  );
}

/** Waiting room (Stories 1 and 4): code, share, both seats, host settings, start. */
export function WaitingRoom({ runtime, state, onLeave }: { runtime: BattleRuntime; state: BattleState; onLeave: () => void }) {
  const [copied, setCopied] = useState(false);
  const snap = state.snapshot;
  if (!snap) return null;
  const me = state.myRole;
  const isHost = me === 'host';
  const friend = friendRole(me);
  const url = state.shareUrl ?? `${runtime.webOrigin}/join/${snap.code}`;

  const share = async () => {
    const text = format(messages.battle.wait.shareText, { code: snap.code });
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: messages.ui.appName, text, url });
        return;
      } catch {
        // cancelled or unsupported: fall back to copying
      }
    }
    await copy(url);
  };
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      // clipboard blocked; the code is on screen anyway
    }
  };

  const notice =
    isHost && snap.lastEvent?.type === 'guestLeft'
      ? format(messages.battle.wait.guestLeft, { name: snap.lastEvent.nickname })
      : isHost && snap.lastEvent?.type === 'guestJoined' && snap.seats.guest
        ? format(messages.battle.wait.guestJoined, { name: snap.lastEvent.nickname })
        : null;

  return (
    <main className={`${styles.screen} ${styles.narrow}`}>
      <h1 className={styles.title}>{messages.battle.wait.title}</h1>
      <section className={styles.card} aria-label={messages.battle.wait.codeLabel}>
        <span className={styles.label}>{messages.battle.wait.codeLabel}</span>
        <span className={styles.code} aria-label={format(messages.battle.wait.codeSpoken, { code: snap.code.split('').join(' ') })}>
          {spaced(snap.code)}
        </span>
        <div className={styles.row}>
          <button type="button" className={styles.primary} onClick={share}>
            <span aria-hidden="true">📤</span> {messages.battle.wait.share}
          </button>
          <button type="button" className={styles.secondary} onClick={() => copy(snap.code)}>
            {copied ? messages.battle.wait.copied : messages.battle.wait.copy}
          </button>
        </div>
      </section>

      <div aria-live="polite" role="status">
        {notice ? (
          <div className={styles.notice}>
            <span className={styles.noticeIcon} aria-hidden="true">
              {snap.lastEvent?.type === 'guestLeft' ? '👋' : '🎉'}
            </span>
            <p>{notice}</p>
          </div>
        ) : null}
      </div>

      <section className={styles.seats}>
        <SeatCard seat={snap.seats.host} label={seatLabel(snap, me, 'host', messages.battle.wait.you)} />
        <SeatCard seat={snap.seats.guest} label={friend ? seatLabel(snap, me, 'guest', messages.battle.wait.you) : ''} />
      </section>

      <section className={styles.card}>
        {isHost ? (
          <>
            <RegionPicker value={snap.settings.region} onChange={(region) => void runtime.store.setSettings({ ...snap.settings, region })} />
            <DifficultyToggle
              value={snap.settings.difficulty}
              onChange={(difficulty) => void runtime.store.setSettings({ ...snap.settings, difficulty })}
            />
          </>
        ) : (
          <p className={styles.settingsReadOnly}>
            {messages.regions[snap.settings.region]} · {snap.settings.difficulty === 'easy' ? messages.ui.easy : messages.ui.hard}
            <br />
            <span className={styles.hint}>{messages.battle.wait.friendPicks}</span>
          </p>
        )}
      </section>

      <div className={styles.row}>
        {isHost ? (
          <button type="button" className={styles.primary} disabled={!snap.seats.guest} onClick={() => void runtime.store.start()}>
            {snap.seats.guest ? messages.battle.wait.start : messages.battle.wait.waiting}
          </button>
        ) : (
          <p className={styles.status}>{messages.battle.wait.waiting}</p>
        )}
        <button type="button" className={styles.secondary} onClick={onLeave}>
          {messages.battle.wait.leave}
        </button>
      </div>
    </main>
  );
}
