import { friendRole, seatLabel, type BattleState, type CurrentUser } from '@flag-rumble/battle-client';
import { getCountry } from '@flag-rumble/flag-data';
import { BATTLE_QUESTIONS } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text, View } from 'react-native';
import { Flag } from '../../components/Flag';
import { useReduceMotion } from '../../platform/a11y';
import type { BattleRuntime } from '../../platform/battle';
import { colors, sizes, space } from '../../theme/tokens';
import { Screen } from '../solo/Screen';
import { PrimaryButton, SecondaryButton, ui } from '../solo/ui';
import { b, Card, Notice } from './kit';

export function ResultsScreen({
  runtime,
  state,
  user,
  onHome,
  onNewBattle,
}: {
  runtime: BattleRuntime;
  state: BattleState;
  user: CurrentUser | null;
  onHome: () => void;
  onNewBattle: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const snap = state.snapshot;
  const battle = snap?.battle;
  const result = battle?.result;
  if (!snap || !battle || !result) return null;
  const me = state.myRole ?? 'host';
  const friend = friendRole(me) ?? 'guest';
  const friendName = snap.seats[friend]?.nickname ?? '';
  const outcome = result.outcome;
  const winner = outcome !== null && 'winner' in outcome ? outcome.winner : null;
  const tie = outcome !== null && 'tie' in outcome;
  const iWon = winner === me;
  const roomOpen = snap.status === 'finished';
  const friendGone = !roomOpen || !snap.seats[friend];

  let headline: string;
  if (result.reason === 'cancelled') headline = messages.battle.cancelled;
  else if (result.reason === 'forfeit' && iWon) headline = messages.battle.result.friendLeft;
  else if (tie) headline = messages.battle.result.tie;
  else if (iWon) headline = messages.battle.result.win;
  else headline = format(messages.battle.result.friendWon, { name: friendName });
  const encourage = !iWon && !tie ? messages.battle.result.encourage[battle.number % messages.battle.result.encourage.length] : null;
  const iAsked = snap.seats[me]?.wantsRematch ?? false;
  const friendAsked = snap.seats[friend]?.wantsRematch ?? false;
  const saveLine =
    user?.kind === 'account'
      ? user.emailConfirmed
        ? messages.battle.result.saved
        : messages.battle.result.confirmToSave
      : user?.pendingEmail
        ? messages.battle.result.confirmToSave
        : null;

  return (
    <Screen testID="battle-results">
      <Text style={ui.title} accessibilityRole="header">
        {messages.battle.result.title}
      </Text>
      {(iWon || tie) && !reduceMotion ? <Text style={styles.celebrate}>{tie ? '🤝' : '🏆'}</Text> : null}
      <Notice icon={iWon || tie ? '🎉' : '🌱'} text={`${headline}${encourage ? ` ${encourage}` : ''}`} testID="battle-headline" />
      <View style={styles.scores}>
        {(['host', 'guest'] as const).map((role) => (
          <View key={role} style={[styles.scoreCard, winner === role && { backgroundColor: colors.pearTint }]}>
            <Text style={ui.label}>{seatLabel(snap, me, role, messages.battle.wait.you)}</Text>
            <Text style={b.hint}>
              {snap.seats[role]?.kind === 'account' ? `⭐ ${messages.battle.wait.badgePlayer}` : `👤 ${messages.battle.wait.badgeGuest}`}
            </Text>
            <Text style={b.big}>{battle.scores[role]}</Text>
            <Text style={ui.body}>{format(messages.battle.result.outOf, { correct: result.correct[role], total: BATTLE_QUESTIONS })}</Text>
            {winner === role ? <Text style={ui.label}>🏆 {messages.battle.result.winner}</Text> : null}
          </View>
        ))}
      </View>
      {saveLine ? <Text style={b.hint}>{saveLine}</Text> : null}
      {result.missed[me].length > 0 ? (
        <Card>
          <Text style={ui.label}>{messages.summary.learnTitle}</Text>
          <View style={styles.learn}>
            {result.missed[me].map((code) => (
              <View key={code} style={{ gap: 4, width: 120 }}>
                <Flag code={code} width={120} decorative />
                <Text style={ui.body}>{getCountry(code).name}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
      {friendGone && result.reason !== 'cancelled' ? (
        <Text style={b.status}>{messages.battle.rematch.friendLeft}</Text>
      ) : friendAsked && !iAsked ? (
        <Text style={b.status}>
          {friendName}: {messages.battle.rematch.wants}
        </Text>
      ) : iAsked ? (
        <Text style={b.status}>{format(messages.battle.rematch.waiting, { name: friendName })}</Text>
      ) : null}
      {roomOpen && !friendGone ? (
        <PrimaryButton testID="battle-rematch" label={messages.battle.rematch.button} onPress={() => void runtime.store.rematch()} disabled={iAsked} />
      ) : (
        <PrimaryButton label={messages.battle.rematch.newBattle} onPress={onNewBattle} />
      )}
      <SecondaryButton label={messages.battle.rematch.home} onPress={onHome} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  celebrate: { fontSize: 56, textAlign: 'center' },
  scores: { flexDirection: 'row', gap: space.sm },
  scoreCard: { flex: 1, alignItems: 'center', gap: 4, padding: space.md, borderRadius: sizes.radiusCard, backgroundColor: colors.surface },
  learn: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
