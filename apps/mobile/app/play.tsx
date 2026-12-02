import { getCountry } from '@flag-rumble/flag-data';
import { currentQuestion, remainingMs, type Question } from '@flag-rumble/game-core';
import { feedbackLine, format, messages, streakLine } from '@flag-rumble/kid-copy';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Flag } from '../src/components/Flag';
import { AnswerButton, type AnswerState } from '../src/features/solo/components/AnswerButton';
import { Celebration } from '../src/features/solo/components/Celebration';
import { StreakBadge } from '../src/features/solo/components/StreakBadge';
import { FeedbackPanel } from '../src/features/solo/components/FeedbackPanel';
import { TimerRing } from '../src/features/solo/components/TimerRing';
import { useSolo } from '../src/features/solo/RoundProvider';
import { Screen, SecondaryButton, ui } from '../src/features/solo/ui';
import { sizes } from '../src/theme/tokens';

function answerState(question: Question, code: string): AnswerState {
  const result = question.result;
  if (!result) return 'idle';
  if (code === question.answer) return result.correct ? 'correct' : 'answer';
  if (code === result.picked) return 'picked';
  return 'other';
}

export default function PlayScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { round, now, dispatch } = useSolo();
  const lastBuzz = useRef<number | null>(null);

  useEffect(() => {
    if (!round || round.phase === 'abandoned') router.replace('/');
    else if (round.phase === 'created') dispatch({ type: 'START', now: Date.now() });
    else if (round.phase === 'finished') router.replace('/summary');
  }, [round, router, dispatch]);

  const question = round ? currentQuestion(round) : null;
  const justCorrect = question?.result?.correct ? question.index : null;

  // A light, happy tap on correct answers.
  useEffect(() => {
    if (justCorrect !== null && lastBuzz.current !== justCorrect) {
      lastBuzz.current = justCorrect;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  }, [justCorrect]);

  if (!round || !question) return <Screen>{null}</Screen>;

  const total = round.questions.length;
  const n = question.index + 1;
  const result = question.result;
  const remaining = remainingMs(round, now);
  const cheer = result?.milestone ? streakLine(result.milestone) : null;
  const flagWidth = Math.min(320, width - sizes.gap * 2 - (remaining !== null ? 80 : 0));

  return (
    <Screen testID="play-screen">
      <View style={styles.header}>
        <Text style={ui.label}>{format(messages.ui.questionOf, { n, total })}</Text>
        <StreakBadge streak={round.streak} />
        <Text style={ui.label}>{format(messages.ui.scoreLabel, { score: round.score })}</Text>
      </View>

      <View style={styles.flagRow}>
        <Flag key={question.answer} code={question.answer} width={flagWidth} label={format(messages.ui.flagLabel, { n, total })} />
        {remaining !== null ? <TimerRing remainingMs={remaining} /> : null}
      </View>

      <View style={styles.answers} accessibilityRole="radiogroup">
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
      </View>

      {result ? (
        <FeedbackPanel
          kind={result.feedback}
          line={feedbackLine(result.feedback, getCountry(question.answer).name, round.seed + question.index)}
          points={result.points}
          cheer={cheer}
          onNext={() => dispatch({ type: 'ADVANCE', now: Date.now() })}
        />
      ) : null}

      <SecondaryButton
        label={messages.ui.quit}
        onPress={() => {
          dispatch({ type: 'ABANDON' });
          router.replace('/');
        }}
      />
      {cheer ? <Celebration key={question.index} text={cheer} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  flagRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: sizes.gap },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: sizes.gap },
});
