import { PLAYABLE_REGIONS, type Difficulty, type Region } from '@flag-rumble/flag-data';
import { messages } from '@flag-rumble/kid-copy';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, sizes } from '../../../theme/tokens';
import { ui } from '../ui';

const REGION_ICONS: Record<Region, string> = {
  World: '🌍',
  Africa: '🦁',
  Americas: '🌎',
  Asia: '🐼',
  Europe: '🏰',
  Oceania: '🐨',
};

function Choice({
  selected,
  onPress,
  label,
  hint,
  testID,
}: {
  selected: boolean;
  onPress: () => void;
  label: string;
  hint?: string;
  testID: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      onPress={onPress}
      style={[styles.choice, selected && styles.selected]}
    >
      <Text style={styles.choiceText}>
        {label}
        {selected ? ' ✓' : ''}
      </Text>
      {hint ? <Text style={ui.muted}>{hint}</Text> : null}
    </Pressable>
  );
}

export function RegionPicker({ value, onChange }: { value: Region; onChange: (r: Region) => void }) {
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={messages.ui.regionLabel}>
      <Text style={ui.label}>{messages.ui.regionLabel}</Text>
      <View style={styles.grid}>
        {PLAYABLE_REGIONS.map((region) => (
          <Choice
            key={region}
            testID={`region-${region}`}
            selected={value === region}
            onPress={() => onChange(region)}
            label={`${REGION_ICONS[region]} ${messages.regions[region]}`}
          />
        ))}
      </View>
    </View>
  );
}

export function DifficultyToggle({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={messages.ui.difficultyLabel}>
      <Text style={ui.label}>{messages.ui.difficultyLabel}</Text>
      <View style={styles.grid}>
        <Choice testID="difficulty-easy" selected={value === 'easy'} onPress={() => onChange('easy')} label={`🙂 ${messages.ui.easy}`} hint={messages.ui.easyHint} />
        <Choice testID="difficulty-hard" selected={value === 'hard'} onPress={() => onChange('hard')} label={`💪 ${messages.ui.hard}`} hint={messages.ui.hardHint} />
      </View>
    </View>
  );
}

export function SoundSwitch({ muted, onChange }: { muted: boolean; onChange: (muted: boolean) => void }) {
  return (
    <View style={styles.switchRow}>
      <Text style={ui.label}>
        {muted ? '🔇' : '🔊'} {messages.ui.sound}
      </Text>
      <Switch
        testID="sound"
        value={!muted}
        onValueChange={(on) => onChange(!on)}
        accessibilityLabel={messages.ui.sound}
        trackColor={{ true: colors.primary, false: colors.border }}
      />
    </View>
  );
}

export function RelaxedSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.switchRow}>
      <Text style={ui.label} nativeID="relaxedLabel">
        🐢 {messages.ui.relaxed}
      </Text>
      <Switch
        testID="relaxed"
        value={value}
        onValueChange={onChange}
        accessibilityLabel={`${messages.ui.relaxed}, ${messages.ui.relaxedHint}`}
        trackColor={{ true: colors.primary, false: colors.border }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  choice: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: sizes.answerMinHeight,
    borderRadius: sizes.radius,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  selected: { borderColor: colors.primary, borderWidth: 5, backgroundColor: '#e0e7ff' },
  choiceText: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: sizes.tapMin },
});
