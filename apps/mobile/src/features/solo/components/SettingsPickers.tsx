import { PLAYABLE_REGIONS, type Difficulty, type Region } from '@flag-rumble/flag-data';
import { messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors, fonts, sizes, space } from '../../../theme/tokens';
import { Chunky, ui } from '../ui';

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
    <Chunky
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      onPress={onPress}
      face={selected ? colors.cyanTint : colors.paper2}
      edge={selected ? colors.cyan : colors.rule}
      radius={sizes.radiusAnswer}
      style={styles.choice}
      faceStyle={[styles.choiceFace, selected && styles.selectedFace]}
    >
      <Text style={styles.choiceText} numberOfLines={1}>
        {label}
      </Text>
      {hint ? (
        <Text style={ui.muted} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
      {selected ? (
        <View style={styles.tick}>
          <Text style={styles.tickText}>✓</Text>
        </View>
      ) : null}
    </Chunky>
  );
}

/** Six chunky choice buttons (FR-003). Selected = cyan border + ✓. */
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
            label={messages.regions[region]}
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
        <Choice testID="difficulty-easy" selected={value === 'easy'} onPress={() => onChange('easy')} label={messages.ui.easy} hint={messages.ui.easyHint} />
        <Choice testID="difficulty-hard" selected={value === 'hard'} onPress={() => onChange('hard')} label={messages.ui.hard} hint={messages.ui.hardHint} />
      </View>
    </View>
  );
}

function LabeledSwitch({ label, hint, value, onValueChange, testID }: { label: string; hint?: string; value: boolean; onValueChange: (v: boolean) => void; testID: string }) {
  return (
    <View style={styles.switchRow}>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={hint ? `${label}, ${hint}` : label}
        trackColor={{ true: colors.cyan, false: colors.paper3 }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.paper3}
      />
      <Text style={styles.switchLabel}>
        {label}
        {hint ? <Text style={ui.muted}> · {hint}</Text> : null}
      </Text>
    </View>
  );
}

/** Sound effects on/off. Lives in the top bar. */
export function SoundSwitch({ muted, onChange }: { muted: boolean; onChange: (muted: boolean) => void }) {
  return <LabeledSwitch testID="sound" label={messages.ui.sound} value={!muted} onValueChange={(on) => onChange(!on)} />;
}

/** "No timer" (FR-009a), off by default. */
export function RelaxedSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return <LabeledSwitch testID="relaxed" label={messages.ui.relaxed} hint={messages.ui.relaxedHint} value={value} onValueChange={onChange} />;
}

const styles = StyleSheet.create({
  group: { gap: space.s2xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  choice: { flexBasis: '46%', flexGrow: 1 },
  choiceFace: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.s2xs,
    paddingVertical: space.s2xs,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  selectedFace: { borderColor: colors.cyan },
  choiceText: { fontFamily: fonts.bold, fontSize: sizes.textMd - 1, color: colors.ink },
  tick: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickText: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.surface },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: sizes.tapMin },
  switchLabel: { fontFamily: fonts.bold, fontSize: sizes.textSm, color: colors.ink },
});
