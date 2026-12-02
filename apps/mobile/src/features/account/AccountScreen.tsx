import type { MeReply } from '@flag-rumble/battle-client';
import { validateNickname } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors, fonts, sizes, space } from '../../theme/tokens';
import { errorText } from '../battle/errors';
import { b, Card, DangerButton, NicknameInput, Notice } from '../battle/kit';
import { useBattle, useCurrentUser } from '../battle/useBattle';
import { Screen } from '../solo/Screen';
import { PrimaryButton, SecondaryButton, ui } from '../solo/ui';

/** Optional accounts (FR-001b, FR-036–FR-040). */
export function AccountScreen() {
  const { runtime } = useBattle();
  const { user, loading, reload } = useCurrentUser(runtime);
  const [me, setMe] = useState<MeReply | null>(null);
  const [meVersion, setMeVersion] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void runtime?.auth.loadMe().then((m) => {
      if (alive) setMe(m);
    });
    return () => {
      alive = false;
    };
  }, [runtime, user?.uid, user?.kind, meVersion]);

  if (!runtime || loading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }
  return (
    <Screen testID="account-screen">
      <Text style={ui.title} accessibilityRole="header">
        {messages.account.title}
      </Text>
      {notice ? <Notice icon="ℹ️" text={notice} /> : null}
      <ConfirmBanner pendingEmail={user?.pendingEmail ?? null} onResend={(e) => runtime.auth.resendConfirmation(e)} />
      {user?.kind === 'account' && me?.kind === 'account' ? (
        <LoggedIn
          me={me}
          onNickname={async (n) => {
            const res = await runtime.api.setNickname(n);
            if (res.ok) setMeVersion((v) => v + 1);
            return res.ok;
          }}
          onLogOut={async () => {
            await runtime.auth.logOut();
            reload();
          }}
          onDelete={async (password) => {
            const res = await runtime.auth.deleteAccount(password);
            if (res.ok) {
              setNotice(messages.account.deleted);
              reload();
              return null;
            }
            return res.code;
          }}
        />
      ) : (
        <LoggedOut
          onLogIn={async (email, password) => {
            const res = await runtime.auth.logIn(email, password);
            if (res.ok) reload();
            return res.ok ? null : res.code;
          }}
          onSignUp={async (input) => {
            const res = await runtime.auth.signUp(input);
            if (res.ok) reload();
            return res.ok ? null : res.code;
          }}
          onForgot={async (email) => {
            await runtime.auth.requestPasswordReset(email);
            setNotice(messages.account.resetSent);
          }}
        />
      )}
    </Screen>
  );
}

export function ConfirmBanner({ pendingEmail, onResend }: { pendingEmail: string | null; onResend: (email: string) => Promise<unknown> }) {
  const [sent, setSent] = useState(false);
  if (!pendingEmail) return null;
  return (
    <View style={{ gap: space.xs }}>
      <Notice icon="✉️" text={sent ? messages.account.confirm.sent : messages.account.confirm.banner} />
      {!sent ? (
        <SecondaryButton
          label={messages.account.confirm.sendAgain}
          onPress={() => {
            void onResend(pendingEmail).then(() => setSent(true));
          }}
        />
      ) : null}
    </View>
  );
}

export function Field({ label, value, onChange, secure, keyboard }: { label: string; value: string; onChange: (v: string) => void; secure?: boolean; keyboard?: 'email-address' }) {
  return (
    <View style={{ gap: space.s2xs }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure ?? false}
        keyboardType={keyboard ?? 'default'}
        autoCapitalize="none"
        autoCorrect={false}
        style={b.input}
      />
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={() => onChange(!value)}
      style={styles.toggle}
    >
      <Switch value={value} onValueChange={onChange} importantForAccessibility="no" accessibilityElementsHidden />
      <Text style={ui.label}>{label}</Text>
    </Pressable>
  );
}

function LoggedOut({
  onLogIn,
  onSignUp,
  onForgot,
}: {
  onLogIn: (email: string, password: string) => Promise<string | null>;
  onSignUp: (input: { email: string; password: string; nickname: string; over13: boolean }) => Promise<string | null>;
  onForgot: (email: string) => Promise<void>;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [nickname, setNickname] = useState('');
  const [over13, setOver13] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canSignUp = over13 && email.includes('@') && password.length >= 8 && validateNickname(nickname).ok;
  const submit = async () => {
    setBusy(true);
    setError(tab === 'login' ? await onLogIn(email.trim(), password) : await onSignUp({ email: email.trim(), password, nickname, over13 }));
    setBusy(false);
  };
  return (
    <Card>
      <Text style={b.hint}>{messages.account.optional}</Text>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['login', 'signup'] as const).map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && { backgroundColor: colors.pear }]}
          >
            <Text style={ui.label}>{t === 'login' ? messages.account.logIn : messages.account.makeAccount}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'signup' ? <Text style={ui.label}>{messages.account.signup.over13}</Text> : null}
      <Field label={messages.account.email} value={email} onChange={setEmail} keyboard="email-address" />
      <Field label={messages.account.password} value={password} onChange={setPassword} secure={!show} />
      <Toggle label={messages.account.showPassword} value={show} onChange={setShow} />
      {tab === 'signup' ? (
        <>
          <NicknameInput value={nickname} onChange={setNickname} touched={false} />
          <Toggle label={messages.account.signup.over13Box} value={over13} onChange={setOver13} />
        </>
      ) : null}
      {error ? (
        <Text style={ui.error} accessibilityLiveRegion="polite">
          {errorText(error)}
        </Text>
      ) : null}
      <PrimaryButton
        label={tab === 'login' ? messages.account.logIn : messages.account.signup.create}
        onPress={submit}
        disabled={busy || (tab === 'signup' ? !canSignUp : !email || !password)}
      />
      {tab === 'login' ? (
        <SecondaryButton label={messages.account.forgot} onPress={() => email.includes('@') && void onForgot(email.trim())} />
      ) : (
        <SecondaryButton label={messages.account.signup.playAsGuest} onPress={() => router.replace('/')} />
      )}
    </Card>
  );
}

function LoggedIn({
  me,
  onNickname,
  onLogOut,
  onDelete,
}: {
  me: Extract<MeReply, { kind: 'account' }>;
  onNickname: (n: string) => Promise<boolean>;
  onLogOut: () => Promise<void>;
  onDelete: (password: string) => Promise<string | null>;
}) {
  const [nickname, setNickname] = useState(me.nickname ?? '');
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const tiles = [
    { label: messages.account.stats.played, value: me.stats.played, icon: '🎮' },
    { label: messages.account.stats.wins, value: me.stats.wins, icon: '🏆' },
    { label: messages.account.stats.losses, value: me.stats.losses, icon: '🌱' },
    { label: messages.account.stats.ties, value: me.stats.ties, icon: '🤝' },
  ];
  const word = { win: messages.account.history.win, loss: messages.account.history.loss, tie: messages.account.history.tie };
  const icon = { win: '🏆', loss: '🌱', tie: '🤝' };
  return (
    <>
      <Card>
        <Text style={b.hint}>{me.email}</Text>
        <NicknameInput value={nickname} onChange={(v) => {
            setNickname(v);
            setSaved(false);
          }} touched={false} />
        <SecondaryButton
          label={saved ? '✓' : messages.account.saveNickname}
          onPress={() => {
            if (validateNickname(nickname).ok) void onNickname(nickname).then(setSaved);
          }}
        />
      </Card>
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tile} accessible accessibilityLabel={`${t.label}: ${t.value}`}>
            <Text>{t.icon}</Text>
            <Text style={b.big}>{t.value}</Text>
            <Text style={ui.label}>{t.label}</Text>
          </View>
        ))}
      </View>
      <Card>
        <Text style={ui.label}>{messages.account.history.title}</Text>
        {me.history.length === 0 ? (
          <Text style={b.hint}>{messages.account.history.empty}</Text>
        ) : (
          me.history.map((h, i) => (
            <View key={`${h.endedAt}-${i}`} style={styles.historyRow} accessible>
              <Text style={ui.label}>{format(messages.account.history.vs, { name: h.opponentNickname })}</Text>
              <Text style={ui.body}>
                {h.myScore} – {h.opponentScore} · {icon[h.result]} {word[h.result]}
              </Text>
              <Text style={b.hint}>{new Date(h.endedAt).toLocaleDateString()}</Text>
            </View>
          ))
        )}
      </Card>
      <SecondaryButton label={messages.account.logOut} onPress={() => void onLogOut()} />
      <DangerButton label={messages.account.delete.button} onPress={() => setDeleting(true)} />
      <Modal visible={deleting} transparent animationType="slide" onRequestClose={() => setDeleting(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text style={ui.body}>{messages.account.delete.explain}</Text>
            <Field label={messages.account.password} value={password} onChange={setPassword} secure />
            {error ? <Text style={ui.error}>{errorText(error)}</Text> : null}
            <View style={b.row}>
              <DangerButton
                label={messages.account.delete.confirm}
                disabled={!password}
                onPress={() => void onDelete(password).then(setError)}
              />
              <PrimaryButton label={messages.account.delete.cancel} onPress={() => setDeleting(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: space.s2xs },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: sizes.radiusPill, backgroundColor: colors.paper2 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 48 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  tile: { flexGrow: 1, minWidth: 140, alignItems: 'center', padding: space.sm, borderRadius: sizes.radiusCard, backgroundColor: colors.paper2 },
  historyRow: { padding: space.xs, borderRadius: sizes.radiusInput, backgroundColor: colors.paper2, gap: 2 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.paper, padding: space.lg, gap: space.sm, borderTopLeftRadius: sizes.radiusCard, borderTopRightRadius: sizes.radiusCard },
  label: { fontFamily: fonts.bold },
});
