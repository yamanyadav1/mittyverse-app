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
  const { colors, radius, spacing, shadow } = useAppTheme();
  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.primary,
      borderWidth: highlight ? 2 : 0,
      borderRadius: radius.lg,
      padding: spacing.md,
    },
    shadow.card,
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
  card: { overflow: 'visible' },
});
