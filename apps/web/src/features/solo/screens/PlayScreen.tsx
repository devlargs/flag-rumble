import { getCountry } from '@flag-rumble/flag-data';
import { currentQuestion, remainingMs, type Question } from '@flag-rumble/game-core';
import { feedbackLine, format, messages, streakLine } from '@flag-rumble/kid-copy';
import { useEffect } from 'react';
import { Flag } from '../../../components/Flag';
import { AnswerButton, type AnswerState } from '../components/AnswerButton';
import { Celebration } from '../components/Celebration';
import { FeedbackPanel } from '../components/FeedbackPanel';
import { StreakBadge } from '../components/StreakBadge';
import { TimerRing } from '../components/TimerRing';
import { useSolo } from '../RoundProvider';
import { playSound } from '../sound';
import styles from '../solo.module.css';

function answerState(question: Question, code: string): AnswerState {
  const result = question.result;
  if (!result) return 'idle';
  if (code === question.answer) return result.correct ? 'correct' : 'answer';
  if (code === result.picked) return 'picked';
  return 'other';
}

export function PlayScreen() {
  const { round, now, dispatch, profile } = useSolo();
  const muted = profile?.muted ?? false;

  // Start the clock only once the first question is on screen (FR-019).
  useEffect(() => {
    if (round?.phase === 'created') dispatch({ type: 'START', now: Date.now() });
  }, [round?.phase, dispatch]);

  const question = round ? currentQuestion(round) : null;
  const resultKey = question?.result ? `${question.index}:${question.result.feedback}:${question.result.milestone ?? ''}` : null;

  // One sound per answer: chime when right, a soft neutral tone otherwise (never a buzzer).
  useEffect(() => {
    if (!resultKey || muted) return;
    const [, feedback, milestone] = resultKey.split(':');
    playSound(milestone ? 'cheer' : feedback === 'correct' ? 'correct' : 'reveal');
  }, [resultKey, muted]);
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
          onClick={() => dispatch({ type: 'ABANDON' })}
        >
          {messages.ui.quit}
        </button>
      </div>
    </main>
  );
}
