import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';

import { AppText } from './AppText';

export type ChipTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface ChipProps {
  label: string;
  tone?: ChipTone;
  icon?: ComponentProps<typeof Ionicons>['name'];
}

export function Chip({ label, tone = 'neutral', icon }: ChipProps) {
  const { colors, radius } = useAppTheme();
  const map = {
    primary: [colors.primarySoft, colors.primary],
    success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    info: [colors.infoSoft, colors.info],
    neutral: [colors.surfaceAlt, colors.textMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.chip, { backgroundColor: bg, borderRadius: radius.pill }]}>
      {icon ? <Ionicons name={icon} size={13} color={fg} /> : null}
      <AppText variant="caption" color={fg} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  label: { fontWeight: '700' },
});
