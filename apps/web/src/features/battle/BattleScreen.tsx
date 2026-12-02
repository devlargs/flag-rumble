'use client';

import { friendRole, seatLabel, type BattleState } from '@flag-rumble/battle-client';
import { getCountry } from '@flag-rumble/flag-data';
import { BATTLE_QUESTIONS } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useState } from 'react';
import { Flag } from '../../components/Flag';
import type { BattleRuntime } from '../../platform/battle';
import { TimerRing } from '../solo/components/TimerRing';
import { useServerNow } from './useBattle';
import styles from './battle.module.css';

type AnswerState = 'idle' | 'picked' | 'correct' | 'other';

/** Countdown, question and reveal (Story 2). Everything is server-timed. */
export function BattleScreen({ runtime, state, onLeave }: { runtime: BattleRuntime; state: BattleState; onLeave: () => void }) {
  const now = useServerNow(runtime, 100);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const snap = state.snapshot;
  const battle = snap?.battle;
  if (!snap || !battle) return null;
  const me = state.myRole ?? 'host';
  const friend = friendRole(me) ?? 'guest';
  const friendName = snap.seats[friend]?.nickname ?? '';
  const q = battle.question;
  const away = snap.seats[friend]?.connection === 'away';

  const chips = (
    <div className={styles.chips}>
      {(['host', 'guest'] as const).map((role) => (
        <span key={role} className={styles.chip} data-me={role === me}>
          {seatLabel(snap, me, role, messages.battle.wait.you)} {battle.scores[role]}
          {q && !q.reveal && q.answered[role] && role !== me ? (
            <span className={styles.badge}>
              <span aria-hidden="true">✓</span> {messages.battle.answered.badge}
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );

  let body: React.ReactNode;
  if (battle.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(((battle.countdownEndsAt ?? now) - now) / 1000));
    body = (
      <div className={styles.countdown} role="timer" aria-live="assertive" aria-label={`${messages.battle.countdown.ready} ${n}`}>
        {n}
      </div>
    );
  } else if (q) {
    const shown = now >= q.showAt;
    const reveal = q.reveal;
    const myPick = state.myPick?.questionIndex === q.index ? state.myPick.code : null;
    const remaining = Math.max(0, q.closesAt - now);
    const stateOf = (code: string): AnswerState => {
      if (reveal) return code === reveal.answer ? 'correct' : code === reveal[me].picked ? 'picked' : 'other';
      return code === myPick ? 'picked' : 'idle';
    };
    const n = q.index + 1;
    body = (
      <>
        <section className={styles.stage} aria-label={format(messages.battle.questionOf, { n, total: BATTLE_QUESTIONS })}>
          {shown ? (
            <Flag code={q.flag} label={format(messages.ui.flagLabel, { n, total: BATTLE_QUESTIONS })} />
          ) : (
            <p className={styles.status}>{messages.battle.countdown.ready}</p>
          )}
          {shown && !reveal ? <TimerRing remainingMs={remaining} /> : null}
        </section>
        <div className={styles.answers} role="group" aria-label={format(messages.battle.questionOf, { n, total: BATTLE_QUESTIONS })}>
          {q.choices.map((code) => {
            const s = stateOf(code);
            return (
              <button
                key={code}
                type="button"
                className={styles.answer}
                data-state={s}
                data-country={code}
                disabled={!shown || Boolean(reveal) || myPick !== null}
                onClick={() => void runtime.store.answer(code)}
              >
                <span>{getCountry(code).name}</span>
                {s === 'correct' ? (
                  <span className={styles.answerBadge}>✓ {messages.ui.answerBadge}</span>
                ) : s === 'picked' ? (
                  <span className={styles.answerBadge}>{messages.battle.answered.yourPick}</span>
                ) : null}
              </button>
            );
          })}
        </div>
        <div aria-live="polite" role="status">
          {reveal ? (
            <div className={styles.reveal}>
              <p>{format(messages.battle.reveal.answerIs, { country: getCountry(reveal.answer).name })}</p>
              <p>
                <span aria-hidden="true">{reveal[me].correct ? '✓ ' : '• '}</span>
                {reveal[me].correct ? format(messages.battle.reveal.youRight, { score: reveal[me].points }) : messages.battle.reveal.youMiss}
              </p>
              <p>
                <span aria-hidden="true">{reveal[friend].correct ? '✓ ' : '• '}</span>
                {reveal[friend].correct
                  ? format(messages.battle.reveal.friendRight, { name: friendName, score: reveal[friend].points })
                  : format(messages.battle.reveal.friendMiss, { name: friendName })}
              </p>
            </div>
          ) : myPick ? (
            <p className={styles.status}>
              {state.lastAnswerAccepted === false ? messages.battle.answered.late : format(messages.battle.answered.waiting, { name: friendName })}
            </p>
          ) : null}
        </div>
      </>
    );
  }

  return (
    <main className={styles.screen}>
      <div className={styles.battleHead}>
        <span className={styles.label}>
          {q ? format(messages.battle.questionOf, { n: q.index + 1, total: BATTLE_QUESTIONS }) : messages.battle.countdown.ready}
        </span>
        {chips}
      </div>
      <div aria-live="polite">
        {away ? (
          <div className={styles.notice}>
            <span className={styles.noticeIcon} aria-hidden="true">
              📶
            </span>
            <p>{format(messages.battle.away.banner, { name: friendName })}</p>
          </div>
        ) : null}
      </div>
      {body}
      <div className={styles.row}>
        <button type="button" className={styles.secondary} onClick={() => setConfirmLeave(true)}>
          {messages.battle.wait.leave}
        </button>
      </div>
      {confirmLeave ? (
        <div className={styles.backdrop} role="presentation" onClick={() => setConfirmLeave(false)}>
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={messages.battle.leaveConfirm} onClick={(e) => e.stopPropagation()}>
            <p className={styles.seatName}>{messages.battle.leaveConfirm}</p>
            <div className={styles.row}>
              <button type="button" className={styles.danger} onClick={onLeave}>
                {messages.battle.leaveYes}
              </button>
              <button type="button" className={styles.primary} onClick={() => setConfirmLeave(false)} autoFocus>
                {messages.battle.leaveNo}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
