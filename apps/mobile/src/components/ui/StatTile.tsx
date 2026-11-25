import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface StatTileProps {
  label: string;
  value: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  tone?: string;
  onPress?: () => void;
}

export function StatTile({ label, value, icon, tone, onPress }: StatTileProps) {
  const { colors, radius, spacing } = useAppTheme();
  const color = tone ?? colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: pressed ? colors.primarySoft : colors.surfaceAlt,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.xs,
        },
      ]}
    >
      <View style={styles.row}>
        <Ionicons name={icon} size={18} color={color} />
        <AppText variant="caption" muted numberOfLines={1} style={{ flex: 1 }}>
          {label}
        </AppText>
      </View>
      <AppText variant="heading" color={color}>
        {value}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minWidth: 140 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
