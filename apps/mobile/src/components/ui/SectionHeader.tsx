import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Editorial section header: purple bar + uppercase overline . */
export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <View style={[styles.bar, { backgroundColor: colors.primary }]} />
      <AppText variant="overline" style={{ flex: 1 }}>
        {title}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
          <AppText variant="label" color={colors.primary}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  bar: { width: 4, height: 16, borderRadius: 2 },
});
