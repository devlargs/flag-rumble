import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { BattleGate } from '../../src/features/battle/BattleGate';
import { Notice } from '../../src/features/battle/kit';
import { useBattle, useCurrentUser } from '../../src/features/battle/useBattle';
import { Screen } from '../../src/features/solo/Screen';
import { PrimaryButton, SecondaryButton } from '../../src/features/solo/ui';

/** Opened from the confirmation email link (FR-001d). */
function Confirmed() {
  const router = useRouter();
  const { runtime } = useBattle();
  const { user, loading } = useCurrentUser(runtime);
  return (
    <Screen>
      {!loading ? (
        <Notice
          icon={user?.emailConfirmed ? '✅' : '✉️'}
          text={user?.emailConfirmed ? messages.account.confirm.done : messages.account.confirm.banner}
        />
      ) : null}
      <PrimaryButton label={messages.battle.home.create} onPress={() => router.replace('/battle')} />
      <SecondaryButton label={messages.account.title} onPress={() => router.replace('/account')} />
    </Screen>
  );
}

export default function ConfirmedRoute() {
  return (
    <BattleGate>
      <Confirmed />
    </BattleGate>
  );
}
