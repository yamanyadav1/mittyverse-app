import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';

export function StudentStarter() {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View style={{ gap: spacing.lg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.lg,
          backgroundColor: colors.primarySoft,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.outline,
        }}
      >
        <Ionicons name="calendar-outline" size={36} color={colors.primary} />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <AppText variant="heading">Your first session</AppText>
          <AppText muted>Your mentor will post your first session here.</AppText>
        </View>
      </View>
      <AppText variant="title" accessibilityRole="header">
        Get started
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Complete your profile"
        onPress={() => router.push('/student/profile')}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.md,
          minHeight: 88,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.outline,
          backgroundColor: pressed ? colors.primarySoft : colors.surface,
        })}
      >
        <Ionicons name="person-outline" size={32} color={colors.primary} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="heading">Complete your profile</AppText>
          <AppText muted>Add your photo and skills</AppText>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}
