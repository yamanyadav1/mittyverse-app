import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme';

interface CardProps extends PropsWithChildren {
  onPress?: () => void;
  style?: ViewStyle;
  /** Highlighted card gets a purple frame (used for today's work). */
  highlight?: boolean;
  accessibilityLabel?: string;
}

export function Card({ children, onPress, style, highlight, accessibilityLabel }: CardProps) {
  const { colors, radius, spacing } = useAppTheme();
  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: highlight ? colors.primary : colors.border,
      borderWidth: highlight ? 2 : 1,
      borderRadius: radius.lg,
      padding: spacing.md + 4,
    },
    style,
  ];

  if (!onPress) return <View style={cardStyle}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [cardStyle, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: '#2E1065',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
