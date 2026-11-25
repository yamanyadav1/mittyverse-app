import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const { colors, radius } = useAppTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={[styles.track, { backgroundColor: colors.primarySoft, borderRadius: radius.pill }]}
    >
      <View
        style={{
          width: `${pct}%`,
          height: '100%',
          backgroundColor: color ?? colors.primary,
          borderRadius: radius.pill,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ track: { height: 8, overflow: 'hidden' } });
