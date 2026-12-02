import { MIN_PASSWORD } from '@flag-rumble/battle-client';
import { messages } from '@flag-rumble/kid-copy';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { Field, Toggle } from '../../src/features/account/AccountScreen';
import { latestRecovery, recoverFromLink } from '../../src/features/account/recovery';
import { BattleGate } from '../../src/features/battle/BattleGate';
import { errorText } from '../../src/features/battle/errors';
import { b, Card, Notice } from '../../src/features/battle/kit';
import { useBattle, useCurrentUser } from '../../src/features/battle/useBattle';
import { Screen } from '../../src/features/solo/Screen';
import { PrimaryButton, SecondaryButton, ui } from '../../src/features/solo/ui';
import { colors } from '../../src/theme/tokens';

/**
 * Starts the recovery session from the link before anything else touches auth,
 * so a fresh guest sign-in can't replace it.
 */
function RecoveryGate() {
  const [ready, setReady] = useState(false);
  // Cold start: the link is the initial URL. Warm start: the root layout already started it.
  useEffect(() => {
    let alive = true;
    void (async () => {
      const initial = await Linking.getInitialURL().catch(() => null);
      await (recoverFromLink(initial) ?? latestRecovery());
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!ready) return <Checking />;
  return <ResetPassword />;
}

function Checking() {
  return (
    <Screen>
      <Text style={b.hint}>{messages.account.reset.checking}</Text>
      <ActivityIndicator color={colors.ink} />
    </Screen>
  );
}

/** Opened from the password reset email (R20): pick a new password. */
function ResetPassword() {
  const router = useRouter();
  const { runtime } = useBattle();
  const { user, loading } = useCurrentUser(runtime);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!runtime || loading) return <Checking />;

  const submit = async () => {
    setBusy(true);
    const res = await runtime.auth.updatePassword(password);
    setBusy(false);
    if (res.ok) setDone(true);
    else setError(res.code);
  };

  return (
    <Screen testID="reset-password-screen">
      <Text style={ui.title} accessibilityRole="header">
        {messages.account.reset.title}
      </Text>
      {done ? (
        <>
          <Notice icon="✅" text={messages.account.reset.done} />
          <PrimaryButton label={messages.battle.home.create} onPress={() => router.replace('/battle')} />
          <SecondaryButton label={messages.account.title} onPress={() => router.replace('/account')} />
        </>
      ) : user?.kind !== 'account' ? (
        <>
          <Notice icon="⏰" text={messages.account.reset.expired} />
          <PrimaryButton label={messages.account.reset.getNewLink} onPress={() => router.replace('/account')} />
        </>
      ) : (
        <Card>
          {user.email ? <Text style={b.hint}>{user.email}</Text> : null}
          <Field
            label={messages.account.reset.newPassword}
            value={password}
            onChange={(v) => {
              setPassword(v);
              setError(null);
            }}
            secure={!show}
          />
          <Toggle label={messages.account.showPassword} value={show} onChange={setShow} />
          <Text style={b.hint}>{messages.account.signup.weakPassword}</Text>
          {error ? (
            <Text style={ui.error} accessibilityLiveRegion="polite">
              {errorText(error)}
            </Text>
          ) : null}
          <PrimaryButton label={messages.account.reset.save} onPress={submit} disabled={busy || password.length < MIN_PASSWORD} />
        </Card>
      )}
    </Screen>
  );
}

export default function ResetPasswordRoute() {
  return (
    <BattleGate>
      <RecoveryGate />
    </BattleGate>
  );
}
