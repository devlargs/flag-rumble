import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';
import { battleConfig, checkOnline } from '../../platform/battle';
import { colors } from '../../theme/tokens';
import { Screen } from '../solo/Screen';
import { PrimaryButton } from '../solo/ui';
import { Notice } from './kit';

/** Battles are online-only (FR-033): no internet or config → friendly note + "Play solo". */
export function BattleGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [online, setOnline] = useState<boolean | null>(battleConfig.available ? null : false);
  useEffect(() => {
    if (!battleConfig.available) return;
    let alive = true;
    void checkOnline().then((ok) => alive && setOnline(ok));
    return () => {
      alive = false;
    };
  }, []);
  if (online === null) {
    return (
      <Screen>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }
  if (online) return <>{children}</>;
  return (
    <Screen testID="battle-offline">
      <Notice icon="📡" text={messages.battle.offline} />
      <PrimaryButton label={messages.battle.playSolo} onPress={() => router.replace('/')} />
    </Screen>
  );
}
