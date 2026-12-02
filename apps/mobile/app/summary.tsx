import { format, messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Text } from 'react-native';
import { useSolo } from '../src/features/solo/RoundProvider';
import { PrimaryButton, Screen, ui } from '../src/features/solo/ui';

export default function SummaryScreen() {
  const router = useRouter();
  const { round, newRound } = useSolo();

  useEffect(() => {
    if (!round || round.phase !== 'finished') router.replace('/');
  }, [round, router]);

  if (!round || round.phase !== 'finished') return <Screen>{null}</Screen>;

  return (
    <Screen testID="summary-screen">
      <Text style={ui.title} accessibilityRole="header">
        {format(messages.summary.title, { name: round.nickname })}
      </Text>
      <Text style={[ui.label, { textAlign: 'center' }]} testID="final-score">
        {format(messages.summary.score, { score: round.score })}
      </Text>
      <PrimaryButton
        label={messages.ui.playAgain}
        onPress={() => {
          newRound(round.nickname, round.settings);
          router.replace('/play');
        }}
      />
    </Screen>
  );
}
