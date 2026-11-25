import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';

import type { LoginRole } from './auth.schema';

export const ROLE_OPTIONS: { value: LoginRole; label: string }[] = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'MENTOR', label: 'Mentor' },
];

export function BrandMark() {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.md }}>
      {/* Placeholder monogram: swap for the official Mittyverse logo in assets/. */}
      <View style={[styles.mark, { backgroundColor: colors.primary }]}>
        <AppText variant="title" color={colors.onPrimary}>
          M
        </AppText>
      </View>
      <View style={{ gap: 2 }}>
        <AppText variant="overline" color={colors.primary}>
          Mittyverse Makerspace
        </AppText>
        <AppText variant="display">Learn by doing.</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
