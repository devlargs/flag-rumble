import { getCountry } from '@flag-rumble/flag-data';
import { currentQuestion, remainingMs, type Question } from '@flag-rumble/game-core';
import { feedbackLine, format, messages, streakLine } from '@flag-rumble/kid-copy';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { Flag } from '../src/components/Flag';
import { AnswerButton, type AnswerState } from '../src/features/solo/components/AnswerButton';
import { Celebration } from '../src/features/solo/components/Celebration';
import { StreakBadge } from '../src/features/solo/components/StreakBadge';
import { FeedbackPanel } from '../src/features/solo/components/FeedbackPanel';
import { TimerRing } from '../src/features/solo/components/TimerRing';
import { useSolo } from '../src/features/solo/RoundProvider';
import { playSound } from '../src/features/solo/sound';
import { useScreenReader } from '../src/platform/a11y';
import { SecondaryButton, ui } from '../src/features/solo/ui';
import { Screen } from '../src/features/solo/Screen';
import { Mascot } from '../src/features/solo/components/Mascot';
import { ProgressDots } from '../src/features/solo/components/ProgressDots';
import { colors, fonts, sizes, space } from '../src/theme/tokens';

// The flag card fills whatever height is left after the header, answers and footer, so the
// whole question — including Next — fits on one screen on any iPhone or Android phone.
const STAGE_PAD_TOP = space.sm;
const STAGE_PAD_BOTTOM = space.lg; // room for the mascot hanging off the bottom edge
const STAGE_MIN_HEIGHT = 140;
const FLAG_MAX_WIDTH = 340;
const FLAG_MIN_WIDTH = 120;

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
  const { round, now, dispatch, profile } = useSolo();
  const muted = profile?.muted ?? false;
  const screenReader = useScreenReader();
  const lastBuzz = useRef<number | null>(null);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);
  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setStage((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
  };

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
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    }
  }, [justCorrect]);

  const feedbackText = question?.result
    ? [
        feedbackLine(
          question.result.feedback,
          getCountry(question.answer).name,
          (round?.seed ?? 0) + question.index,
        ),
        question.result.milestone ? streakLine(question.result.milestone) : '',
      ].join(' ')
    : null;
  const resultKey = question?.result
    ? `${question.index}:${question.result.feedback}:${question.result.milestone ?? ''}`
    : null;

  // One sound per answer: chime when right, a soft neutral tone otherwise (never a buzzer).
  useEffect(() => {
    if (!resultKey || muted) return;
    const [, feedback, milestone] = resultKey.split(':');
    playSound(milestone ? 'cheer' : feedback === 'correct' ? 'correct' : 'reveal');
  }, [resultKey, muted]);

  // With VoiceOver/TalkBack on, hold the 3 s auto-advance until the feedback has been spoken
  // (FR-019). iOS reports when an announcement ends; Android falls back to an estimate.
  useEffect(() => {
    if (!screenReader || !resultKey || !feedbackText) return;
    dispatch({ type: 'PAUSE', now: Date.now() });
    let resumed = false;
    const resume = () => {
      if (resumed) return;
      resumed = true;
      dispatch({ type: 'RESUME', now: Date.now() });
    };
    const sub = AccessibilityInfo.addEventListener('announcementFinished', resume);
    const words = feedbackText.split(/\s+/).length;
    const fallback = setTimeout(resume, 1000 + words * 450);
    return () => {
      sub.remove();
      clearTimeout(fallback);
    };
    // feedbackText is derived from resultKey; re-running on it would double-pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenReader, resultKey, dispatch]);

  if (!round || !question) return <Screen>{null}</Screen>;

  const total = round.questions.length;
  const n = question.index + 1;
  const result = question.result;
  const remaining = remainingMs(round, now);
  const cheer = result?.milestone ? streakLine(result.milestone) : null;
  const flagWidth = stage
    ? Math.max(
        FLAG_MIN_WIDTH,
        Math.min(
          FLAG_MAX_WIDTH,
          stage.w - space.md * 2,
          ((stage.h - STAGE_PAD_TOP - STAGE_PAD_BOTTOM) * 4) / 3,
        ),
      )
    : Math.min(FLAG_MAX_WIDTH, width - space.sm * 2 - space.md * 2);

  return (
    <Screen testID="play-screen" contentStyle={styles.content}>
      <View style={styles.head}>
        <View style={{ gap: space.s2xs }}>
          <Text style={ui.label}>{format(messages.ui.questionOf, { n, total })}</Text>
          <ProgressDots questions={round.questions} current={question.index} />
        </View>
        <View style={styles.stats}>
          <StreakBadge streak={round.streak} />
          <Text style={styles.score}>{format(messages.ui.scoreLabel, { score: round.score })}</Text>
        </View>
      </View>

      <View style={styles.stage} onLayout={onStageLayout}>
        <View style={styles.flagSlot}>
          <Flag
            key={question.answer}
            code={question.answer}
            width={flagWidth}
            label={format(messages.ui.flagLabel, { n, total })}
          />
        </View>
        {remaining !== null ? (
          <View style={styles.timer}>
            <TimerRing remainingMs={remaining} />
          </View>
        ) : null}
        <View style={styles.mascot}>
          <Mascot
            key={result?.correct ? `cheer-${n}` : 'wave'}
            mood={result?.correct ? 'cheer' : 'wave'}
          />
        </View>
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
          line={feedbackLine(
            result.feedback,
            getCountry(question.answer).name,
            round.seed + question.index,
          )}
          points={result.points}
          cheer={cheer}
          onNext={() => dispatch({ type: 'ADVANCE', now: Date.now() })}
        />
      ) : (
        <SecondaryButton
          label={messages.ui.quit}
          onPress={() => {
            dispatch({ type: 'ABANDON' });
            router.replace('/');
          }}
        />
      )}
      {cheer ? <Celebration key={question.index} text={cheer} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  stats: { flexDirection: 'row', alignItems: 'center', gap: space.s2xs },
  score: {
    fontFamily: fonts.extrabold,
    fontSize: sizes.textSm,
    color: colors.ink,
    backgroundColor: colors.surface,
    paddingHorizontal: space.sm,
    paddingVertical: space.s3xs,
    borderRadius: 999,
    overflow: 'hidden',
    borderBottomWidth: 3,
    borderBottomColor: colors.rule,
  },
  content: { gap: space.sm, paddingBottom: space.sm },
  stage: {
    flex: 1,
    minHeight: STAGE_MIN_HEIGHT,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.pearTint,
    borderBottomWidth: 6,
    borderBottomColor: colors.pear,
  },
  timer: {
    position: 'absolute',
    top: -12,
    right: -6,
    padding: space.s3xs,
    borderRadius: 40,
    backgroundColor: colors.surface,
    borderBottomWidth: 4,
    borderBottomColor: colors.rule,
  },
  // Absolutely filled so the flag's size never feeds back into the stage's measured height.
  flagSlot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: STAGE_PAD_TOP,
    paddingBottom: STAGE_PAD_BOTTOM,
  },
  mascot: { position: 'absolute', left: space.sm, bottom: -32 },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
});
