import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface ScreenHeaderProps {
  title: string;
  overline?: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}

/** Big editorial page title with an optional back button. */
export function ScreenHeader({ title, overline, subtitle, back, right }: ScreenHeaderProps) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      {back ? (
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.back}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          {overline ? (
            <AppText variant="overline" color={colors.primary}>
              {overline}
            </AppText>
          ) : null}
          <AppText variant="display">{title}</AppText>
          {subtitle ? (
            <AppText variant="caption" muted style={{ fontSize: 13 }}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  back: {
    width: HIT_TARGET,
    height: HIT_TARGET,
    justifyContent: 'center',
    marginLeft: -8,
    paddingLeft: 8,
  },
});
