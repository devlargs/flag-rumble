import { friendRole, seatLabel, type BattleState } from '@flag-rumble/battle-client';
import { format, messages } from '@flag-rumble/kid-copy';
import { Share, Text, View } from 'react-native';
import type { BattleRuntime } from '../../platform/battle';
import { space } from '../../theme/tokens';
import { DifficultyToggle, RegionPicker } from '../solo/components/SettingsPickers';
import { Screen } from '../solo/Screen';
import { PrimaryButton, SecondaryButton, ui } from '../solo/ui';
import { b, Card, Notice, SeatCard } from './kit';

/** Waiting room (Stories 1 and 4). Share uses the iOS share sheet / Android chooser. */
export function WaitingRoom({ runtime, state, onLeave }: { runtime: BattleRuntime; state: BattleState; onLeave: () => void }) {
  const snap = state.snapshot;
  if (!snap) return null;
  const me = state.myRole;
  const isHost = me === 'host';
  const url = state.shareUrl ?? `${runtime.webOrigin}/join/${snap.code}`;
  const share = () =>
    void Share.share({ message: `${format(messages.battle.wait.shareText, { code: snap.code })}\n${url}` }).catch(() => undefined);

  const notice =
    isHost && snap.lastEvent?.type === 'guestLeft'
      ? format(messages.battle.wait.guestLeft, { name: snap.lastEvent.nickname })
      : isHost && snap.lastEvent?.type === 'guestJoined' && snap.seats.guest
        ? format(messages.battle.wait.guestJoined, { name: snap.lastEvent.nickname })
        : null;

  return (
    <Screen testID="battle-waiting">
      <Text style={ui.title} accessibilityRole="header">
        {messages.battle.wait.title}
      </Text>
      <Card>
        <Text style={ui.label}>{messages.battle.wait.codeLabel}</Text>
        <Text
          style={b.code}
          testID="battle-room-code"
          accessibilityLabel={format(messages.battle.wait.codeSpoken, { code: snap.code.split('').join(' ') })}
        >
          {`${snap.code.slice(0, 3)} ${snap.code.slice(3)}`}
        </Text>
        <PrimaryButton label={`📤 ${messages.battle.wait.share}`} onPress={share} />
      </Card>

      {notice ? <Notice icon={snap.lastEvent?.type === 'guestLeft' ? '👋' : '🎉'} text={notice} /> : null}

      <View style={{ gap: space.xs }}>
        <SeatCard seat={snap.seats.host} label={seatLabel(snap, me, 'host', messages.battle.wait.you)} />
        <SeatCard seat={snap.seats.guest} label={friendRole(me) ? seatLabel(snap, me, 'guest', messages.battle.wait.you) : ''} />
      </View>

      <Card>
        {isHost ? (
          <>
            <RegionPicker value={snap.settings.region} onChange={(region) => void runtime.store.setSettings({ ...snap.settings, region })} />
            <DifficultyToggle
              value={snap.settings.difficulty}
              onChange={(difficulty) => void runtime.store.setSettings({ ...snap.settings, difficulty })}
            />
          </>
        ) : (
          <View>
            <Text style={ui.label}>
              {messages.regions[snap.settings.region]} · {snap.settings.difficulty === 'easy' ? messages.ui.easy : messages.ui.hard}
            </Text>
            <Text style={b.hint}>{messages.battle.wait.friendPicks}</Text>
          </View>
        )}
      </Card>

      {isHost ? (
        <PrimaryButton
          testID="battle-start"
          label={snap.seats.guest ? messages.battle.wait.start : messages.battle.wait.waiting}
          onPress={() => void runtime.store.start()}
          disabled={!snap.seats.guest}
        />
      ) : (
        <Text style={b.status}>{messages.battle.wait.waiting}</Text>
      )}
      <SecondaryButton label={messages.battle.wait.leave} onPress={onLeave} />
    </Screen>
  );
}
