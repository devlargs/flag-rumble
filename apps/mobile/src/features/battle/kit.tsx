import type { SeatView } from '@flag-rumble/game-core';
import { validateNickname } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import type { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts, sizes, space } from '../../theme/tokens';
import { Chunky, ui } from '../solo/ui';

export const b = StyleSheet.create({
  card: {
    gap: space.sm,
    padding: space.md,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.surface,
    borderBottomWidth: 6,
    borderBottomColor: colors.rule,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center' },
  input: {
    minHeight: 56,
    borderRadius: sizes.radiusInput,
    borderWidth: 3,
    borderColor: colors.rule,
    backgroundColor: colors.paper,
    paddingHorizontal: space.sm,
    fontFamily: fonts.bold,
    fontSize: sizes.textLg,
    color: colors.ink,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    padding: space.sm,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.cyanTint,
  },
  noticeText: { flex: 1, fontFamily: fonts.bold, fontSize: sizes.textMd, color: colors.cyanInk },
  code: { fontFamily: fonts.extrabold, fontSize: 48, letterSpacing: 6, color: colors.ink },
  seat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.paper2,
    minHeight: 72,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.pear,
  },
  avatarText: { fontFamily: fonts.extrabold, fontSize: sizes.textLg, color: colors.ink },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: sizes.radiusPill,
    backgroundColor: colors.surface,
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: sizes.textXs, color: colors.ink },
  status: { fontFamily: fonts.bold, fontSize: sizes.textMd, color: colors.ink, textAlign: 'center' },
  hint: { fontFamily: fonts.medium, fontSize: sizes.textSm, color: colors.ink2 },
  big: { fontFamily: fonts.extrabold, fontSize: 44, color: colors.ink },
});

export function Notice({ icon, text, testID }: { icon: string; text: string; testID?: string }) {
  return (
    <View style={b.notice} accessible accessibilityLiveRegion="polite" testID={testID}>
      <Text importantForAccessibility="no" accessibilityElementsHidden style={{ fontSize: 22 }}>
        {icon}
      </Text>
      <Text style={b.noticeText}>{text}</Text>
    </View>
  );
}

export function DangerButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Chunky
      accessibilityLabel={label}
      face={colors.coralTint}
      edge={colors.rule}
      radius={sizes.radiusPill}
      onPress={onPress}
      disabled={disabled}
      style={{ alignSelf: 'flex-start' }}
      faceStyle={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md }}
    >
      <Text style={{ fontFamily: fonts.bold, fontSize: sizes.textMd, color: colors.coralInk }}>{label}</Text>
    </Chunky>
  );
}

export function NicknameInput({ value, onChange, touched }: { value: string; onChange: (v: string) => void; touched: boolean }) {
  const result = validateNickname(value);
  const error = !result.ok && (touched || value.length > 0) ? messages.nickname[result.reason] : null;
  return (
    <View style={{ gap: space.s2xs }}>
      <Text style={ui.label}>{messages.ui.nameLabel}</Text>
      <TextInput
        testID="battle-nickname"
        accessibilityLabel={messages.ui.nameLabel}
        value={value}
        onChangeText={onChange}
        placeholder={messages.ui.namePlaceholder}
        placeholderTextColor={colors.ink2}
        autoCorrect={false}
        autoCapitalize="words"
        maxLength={24}
        style={b.input}
      />
      {error ? (
        <Text style={ui.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function SeatCard({ seat, label }: { seat: SeatView | null; label: string }) {
  if (!seat) {
    return (
      <View style={b.seat}>
        <View style={b.avatar}>
          <Text style={b.avatarText}>?</Text>
        </View>
        <Text style={ui.label}>{messages.battle.wait.empty}</Text>
      </View>
    );
  }
  const badge = seat.kind === 'account' ? messages.battle.wait.badgePlayer : messages.battle.wait.badgeGuest;
  return (
    <View style={b.seat} accessible accessibilityLabel={`${label}, ${badge}`}>
      <View style={b.avatar}>
        <Text style={b.avatarText}>{seat.nickname.slice(0, 1).toUpperCase()}</Text>
      </View>
      <View style={{ gap: 4 }}>
        <Text style={ui.label}>{label}</Text>
        <View style={b.badge}>
          <Text style={b.badgeText}>
            {seat.kind === 'account' ? '⭐ ' : '👤 '}
            {badge}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={b.card}>{children}</View>;
}
