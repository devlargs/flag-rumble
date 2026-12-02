import { friendRole, seatLabel, type BattleState } from '@flag-rumble/battle-client';
import { getCountry } from '@flag-rumble/flag-data';
import { BATTLE_QUESTIONS } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Flag } from '../../components/Flag';
import { announce, useReduceMotion } from '../../platform/a11y';
import type { BattleRuntime } from '../../platform/battle';
import { colors, fonts, sizes, space } from '../../theme/tokens';
import { TimerRing } from '../solo/components/TimerRing';
import { Screen } from '../solo/Screen';
import { Chunky, PrimaryButton, SecondaryButton, ui } from '../solo/ui';
import { b, DangerButton, Notice } from './kit';
import { useServerNow } from './useBattle';

/** Countdown, question and reveal (Story 2). Server-timed; same on iPhone and Android. */
export function BattleScreen({ runtime, state, onLeave }: { runtime: BattleRuntime; state: BattleState; onLeave: () => void }) {
  const now = useServerNow(runtime, 100);
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const snap = state.snapshot;
  const battle = snap?.battle;
  const me = state.myRole ?? 'host';
  const friend = friendRole(me) ?? 'guest';
  const friendName = snap?.seats[friend]?.nickname ?? '';
  const q = battle?.question ?? null;
  const reveal = q?.reveal ?? null;

  // Announce reveals and the friend's answer for VoiceOver / TalkBack.
  const lastAnnounced = useRef<string>('');
  useEffect(() => {
    if (!q) return;
    let msg: string | null = null;
    if (reveal) {
      const mine = reveal[me];
      msg = `${format(messages.battle.reveal.answerIs, { country: getCountry(reveal.answer).name })} ${
        mine.correct ? format(messages.battle.reveal.youRight, { score: mine.points }) : messages.battle.reveal.youMiss
      }`;
    } else if (q.answered[friend]) {
      msg = `${friendName}: ${messages.battle.answered.badge}`;
    }
    const key = `${q.index}:${msg}`;
    if (msg && key !== lastAnnounced.current) {
      lastAnnounced.current = key;
      announce(msg);
    }
  }, [q, reveal, me, friend, friendName]);

  if (!snap || !battle) return null;
  const away = snap.seats[friend]?.connection === 'away';
  const flagWidth = Math.min(width - space.sm * 2, 360);

  let body: React.ReactNode = null;
  if (battle.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(((battle.countdownEndsAt ?? now) - now) / 1000));
    body = (
      <View style={styles.countdown} accessible accessibilityLabel={`${messages.battle.countdown.ready} ${n}`} accessibilityLiveRegion="assertive">
        <Text style={[styles.countdownText, reduceMotion ? null : { transform: [{ scale: 1 + ((battle.countdownEndsAt ?? now) - now) % 1000 / 4000 }] }]}>
          {n}
        </Text>
      </View>
    );
  } else if (q) {
    const shown = now >= q.showAt;
    const myPick = state.myPick?.questionIndex === q.index ? state.myPick.code : null;
    const n = q.index + 1;
    body = (
      <>
        <View style={styles.stage}>
          {shown ? (
            <Flag code={q.flag} width={flagWidth} label={format(messages.ui.flagLabel, { n, total: BATTLE_QUESTIONS })} />
          ) : (
            <Text style={b.status}>{messages.battle.countdown.ready}</Text>
          )}
          {shown && !reveal ? <TimerRing remainingMs={Math.max(0, q.closesAt - now)} /> : null}
        </View>
        <View style={{ gap: space.xs }} accessibilityRole="radiogroup">
          {q.choices.map((code) => {
            const isAnswer = reveal?.answer === code;
            const isPick = (reveal ? reveal[me].picked : myPick) === code;
            const badge = isAnswer ? `✓ ${messages.ui.answerBadge}` : isPick ? messages.battle.answered.yourPick : null;
            return (
              <Chunky
                key={code}
                testID={`battle-answer-${code}`}
                accessibilityLabel={badge ? `${getCountry(code).name}, ${badge}` : getCountry(code).name}
                face={isAnswer ? colors.mintTint : colors.surface}
                edge={isAnswer ? colors.mint : isPick ? colors.cyan : colors.rule}
                radius={sizes.radiusAnswer}
                disabled={!shown || Boolean(reveal) || myPick !== null}
                onPress={() => void runtime.store.answer(code)}
                faceStyle={styles.answerFace}
              >
                <Text style={styles.answerText}>{getCountry(code).name}</Text>
                {badge ? <Text style={styles.answerBadge}>{badge}</Text> : null}
              </Chunky>
            );
          })}
        </View>
        {reveal ? (
          <View style={styles.reveal}>
            <Text style={ui.body}>{format(messages.battle.reveal.answerIs, { country: getCountry(reveal.answer).name })}</Text>
            <Text style={ui.body}>
              {reveal[me].correct ? '✓ ' : '• '}
              {reveal[me].correct ? format(messages.battle.reveal.youRight, { score: reveal[me].points }) : messages.battle.reveal.youMiss}
            </Text>
            <Text style={ui.body}>
              {reveal[friend].correct ? '✓ ' : '• '}
              {reveal[friend].correct
                ? format(messages.battle.reveal.friendRight, { name: friendName, score: reveal[friend].points })
                : format(messages.battle.reveal.friendMiss, { name: friendName })}
            </Text>
          </View>
        ) : myPick ? (
          <Text style={b.status}>
            {state.lastAnswerAccepted === false ? messages.battle.answered.late : format(messages.battle.answered.waiting, { name: friendName })}
          </Text>
        ) : null}
      </>
    );
  }

  return (
    <Screen testID="battle-play">
      <View style={styles.head}>
        <Text style={ui.label}>{q ? format(messages.battle.questionOf, { n: q.index + 1, total: BATTLE_QUESTIONS }) : messages.battle.countdown.ready}</Text>
        <View style={b.row}>
          {(['host', 'guest'] as const).map((role) => (
            <View key={role} style={[styles.chip, role === me && { backgroundColor: colors.pearTint }]}>
              <Text style={styles.chipText}>
                {seatLabel(snap, me, role, messages.battle.wait.you)} {battle.scores[role]}
                {q && !reveal && q.answered[role] && role !== me ? `  ✓ ${messages.battle.answered.badge}` : ''}
              </Text>
            </View>
          ))}
        </View>
      </View>
      {away ? <Notice icon="📶" text={format(messages.battle.away.banner, { name: friendName })} /> : null}
      {body}
      <SecondaryButton label={messages.battle.wait.leave} onPress={() => setConfirmLeave(true)} />
      <Modal visible={confirmLeave} transparent animationType="slide" onRequestClose={() => setConfirmLeave(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text style={ui.label}>{messages.battle.leaveConfirm}</Text>
            <View style={b.row}>
              <DangerButton label={messages.battle.leaveYes} onPress={onLeave} />
              <PrimaryButton label={messages.battle.leaveNo} onPress={() => setConfirmLeave(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.s2xs },
  chip: { minHeight: 44, paddingHorizontal: space.sm, borderRadius: sizes.radiusPill, backgroundColor: colors.surface, justifyContent: 'center' },
  chipText: { fontFamily: fonts.extrabold, fontSize: sizes.textSm, color: colors.ink },
  countdown: { flex: 1, minHeight: 300, alignItems: 'center', justifyContent: 'center' },
  countdownText: { fontFamily: fonts.extrabold, fontSize: 160, color: colors.ink },
  stage: { alignItems: 'center', gap: space.sm },
  answerFace: { minHeight: sizes.answerMinHeight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  answerText: { fontFamily: fonts.extrabold, fontSize: sizes.textMd, color: colors.ink, textAlign: 'center' },
  answerBadge: { fontFamily: fonts.bold, fontSize: sizes.textXs, color: colors.ink },
  reveal: { gap: 4, padding: space.sm, borderRadius: sizes.radiusCard, backgroundColor: colors.surface },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.paper, padding: space.lg, gap: space.sm, borderTopLeftRadius: sizes.radiusCard, borderTopRightRadius: sizes.radiusCard },
});
