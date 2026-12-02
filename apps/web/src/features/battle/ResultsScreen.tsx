'use client';

import { friendRole, seatLabel, type BattleState, type CurrentUser } from '@flag-rumble/battle-client';
import { getCountry } from '@flag-rumble/flag-data';
import { BATTLE_QUESTIONS } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { Flag } from '../../components/Flag';
import type { BattleRuntime } from '../../platform/battle';
import styles from './battle.module.css';

/** Results (Story 3): same outcome on both devices, missed flags, rematch. */
export function ResultsScreen({
  runtime,
  state,
  user,
  onLeave,
}: {
  runtime: BattleRuntime;
  state: BattleState;
  user: CurrentUser | null;
  onLeave: () => void;
}) {
  const snap = state.snapshot;
  const battle = snap?.battle;
  const result = battle?.result;
  if (!snap || !battle || !result) return null;
  const me = state.myRole ?? 'host';
  const friend = friendRole(me) ?? 'guest';
  const friendName = snap.seats[friend]?.nickname ?? '';
  const outcome = result.outcome;
  const iWon = outcome !== null && 'winner' in outcome && outcome.winner === me;
  const tie = outcome !== null && 'tie' in outcome;
  const roomOpen = snap.status === 'finished';
  const friendGone = !roomOpen || !snap.seats[friend];

  let headline: string;
  if (result.reason === 'cancelled') headline = messages.battle.cancelled;
  else if (result.reason === 'forfeit' && iWon) headline = messages.battle.result.friendLeft;
  else if (tie) headline = messages.battle.result.tie;
  else if (iWon) headline = messages.battle.result.win;
  else headline = format(messages.battle.result.friendWon, { name: friendName });
  const encourage = !iWon && !tie ? messages.battle.result.encourage[battle.number % messages.battle.result.encourage.length] : null;

  const missed = result.missed[me];
  const iAsked = snap.seats[me]?.wantsRematch ?? false;
  const friendAsked = snap.seats[friend]?.wantsRematch ?? false;
  const saveLine = user?.kind === 'account' ? (user.emailConfirmed ? messages.battle.result.saved : messages.battle.result.confirmToSave) : user?.pendingEmail ? messages.battle.result.confirmToSave : null;

  return (
    <main className={`${styles.screen} ${styles.narrow}`}>
      <h1 className={styles.title}>{messages.battle.result.title}</h1>
      {iWon || tie ? (
        <div className={styles.celebrate} aria-hidden="true">
          {tie ? '🤝' : '🏆'}
        </div>
      ) : null}
      <div role="status" aria-live="polite" className={styles.notice}>
        <p>
          {headline}
          {encourage ? ` ${encourage}` : ''}
        </p>
      </div>

      <section className={styles.scores}>
        {(['host', 'guest'] as const).map((role) => (
          <div key={role} className={styles.scoreCard} data-winner={outcome !== null && 'winner' in outcome && outcome.winner === role}>
            <span className={styles.seatName}>{seatLabel(snap, me, role, messages.battle.wait.you)}</span>
            <span className={styles.badge}>
              <span aria-hidden="true">{snap.seats[role]?.kind === 'account' ? '⭐' : '👤'}</span>
              {snap.seats[role]?.kind === 'account' ? messages.battle.wait.badgePlayer : messages.battle.wait.badgeGuest}
            </span>
            <span className={styles.big}>{battle.scores[role]}</span>
            <span>{format(messages.battle.result.outOf, { correct: result.correct[role], total: BATTLE_QUESTIONS })}</span>
            {outcome !== null && 'winner' in outcome && outcome.winner === role ? (
              <span className={styles.badge}>
                <span aria-hidden="true">🏆</span> {messages.battle.result.winner}
              </span>
            ) : null}
          </div>
        ))}
      </section>

      {saveLine ? <p className={styles.hint}>{saveLine}</p> : null}

      {missed.length > 0 ? (
        <section className={styles.card}>
          <h2 className={styles.label}>{messages.summary.learnTitle}</h2>
          <ul className={styles.learn}>
            {missed.map((code) => (
              <li key={code}>
                <Flag code={code} label="" size="small" />
                {getCountry(code).name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div aria-live="polite">
        {friendGone && result.reason !== 'cancelled' ? (
          <p className={styles.status}>{messages.battle.rematch.friendLeft}</p>
        ) : friendAsked && !iAsked ? (
          <p className={styles.status}>
            {friendName}: {messages.battle.rematch.wants}
          </p>
        ) : iAsked ? (
          <p className={styles.status}>{format(messages.battle.rematch.waiting, { name: friendName })}</p>
        ) : null}
      </div>

      <div className={styles.row}>
        {roomOpen && !friendGone ? (
          <button type="button" className={styles.primary} disabled={iAsked} onClick={() => void runtime.store.rematch()}>
            {messages.battle.rematch.button}
          </button>
        ) : (
          <Link href="/battle" className={styles.primary} onClick={onLeave}>
            {messages.battle.rematch.newBattle}
          </Link>
        )}
        <Link href="/" className={styles.secondary} onClick={onLeave}>
          {messages.battle.rematch.home}
        </Link>
      </div>
    </main>
  );
}
