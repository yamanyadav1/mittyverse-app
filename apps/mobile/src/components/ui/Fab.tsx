import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface FabProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  loading?: boolean;
  /** Round icon-only button (label is still read by screen readers). */
  round?: boolean;
}

/** Floating action button: the single most common action on a screen, one thumb-tap away. */
export function Fab({ icon, label, onPress, loading, round }: FabProps) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.fab,
        round && styles.round,
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderRadius: radius.pill,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Ionicons name={icon} size={round ? 30 : 22} color={colors.onPrimary} />
      )}
      {round ? null : (
        <AppText variant="label" color={colors.onPrimary}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { width: 60, height: 60, paddingHorizontal: 0, justifyContent: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    minHeight: 56,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#2E1065',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
