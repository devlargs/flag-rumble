'use client';

import { getCountry } from '@flag-rumble/flag-data';
import { currentQuestion, remainingMs, type Question } from '@flag-rumble/game-core';
import { feedbackLine, format, messages, streakLine } from '@flag-rumble/kid-copy';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Flag } from '../../components/Flag';
import { AnswerButton, type AnswerState } from '../../features/solo/components/AnswerButton';
import { Celebration } from '../../features/solo/components/Celebration';
import { FeedbackPanel } from '../../features/solo/components/FeedbackPanel';
import { StreakBadge } from '../../features/solo/components/StreakBadge';
import { TimerRing } from '../../features/solo/components/TimerRing';
import { useSolo } from '../../features/solo/RoundProvider';
import styles from '../../features/solo/solo.module.css';

function answerState(question: Question, code: string): AnswerState {
  const result = question.result;
  if (!result) return 'idle';
  if (code === question.answer) return result.correct ? 'correct' : 'answer';
  if (code === result.picked) return 'picked';
  return 'other';
}

export default function PlayScreen() {
  const router = useRouter();
  const { round, now, dispatch } = useSolo();

  useEffect(() => {
    if (!round || round.phase === 'abandoned') router.replace('/');
    else if (round.phase === 'created') dispatch({ type: 'START', now: Date.now() });
    else if (round.phase === 'finished') router.replace('/play/summary');
  }, [round, router, dispatch]);

  const question = round ? currentQuestion(round) : null;
  if (!round || !question) return <main className={styles.screen} aria-busy="true" />;

  const total = round.questions.length;
  const n = question.index + 1;
  const result = question.result;
  const remaining = remainingMs(round, now);
  const answerName = getCountry(question.answer).name;
  const cheer = result?.milestone ? streakLine(result.milestone) : null;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <span>{format(messages.ui.questionOf, { n, total })}</span>
        <StreakBadge streak={round.streak} />
        <span aria-live="off">{format(messages.ui.scoreLabel, { score: round.score })}</span>
      </header>
      {cheer ? <Celebration key={question.index} text={cheer} /> : null}

      <section className={styles.stage}>
        <div className={styles.flagRow}>
          <Flag key={question.answer} code={question.answer} label={format(messages.ui.flagLabel, { n, total })} />
          {remaining !== null ? <TimerRing remainingMs={remaining} /> : null}
        </div>


        <div className={styles.answers} role="group" aria-label={format(messages.ui.questionOf, { n, total })} style={{ width: '100%' }}>
          {question.choices.map((code) => (
            <AnswerButton
              key={code}
              code={code}
              label={getCountry(code).name}
              state={answerState(question, code)}
              disabled={result !== null}
              onPick={(c) => dispatch({ type: 'ANSWER', code: c, now: Date.now() })}
            />
          ))}
        </div>

        {result ? (
          <FeedbackPanel
            kind={result.feedback}
            line={feedbackLine(result.feedback, answerName, round.seed + question.index)}
            points={result.points}
            cheer={cheer}
            onNext={() => dispatch({ type: 'ADVANCE', now: Date.now() })}
          />
        ) : null}
      </section>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => {
            dispatch({ type: 'ABANDON' });
            router.replace('/');
          }}
        >
          {messages.ui.quit}
        </button>
      </div>
    </main>
  );
}
