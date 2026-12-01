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
  /** Inside another card: light grey box, no shadow. */
  flat?: boolean;
}

export function StatTile({ label, value, icon, tone, onPress, flat }: StatTileProps) {
  const { colors, radius, spacing, shadow, fonts } = useAppTheme();
  const color = tone ?? colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: flat
            ? pressed
              ? '#EAEAEA'
              : colors.surfaceAlt
            : pressed
              ? colors.surfaceAlt
              : colors.surface,
          borderRadius: radius.lg,
          padding: flat ? spacing.sm + 4 : spacing.md,
          gap: spacing.sm,
        },
        flat ? null : shadow.card,
      ]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: flat ? colors.surface : colors.surfaceAlt, borderRadius: radius.md },
        ]}
      >
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={{ gap: 2 }}>
        <AppText
          color={color}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28 }}
        >
          {value}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1} style={{ fontWeight: '600' }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minWidth: 140 },
  icon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});
