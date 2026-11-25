import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Avatar, Screen } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useMyFees } from '@/features/fees/fees.api';
import { LessonFeed } from '@/features/lessons/LessonFeed';
import { useAppTheme } from '@/theme';
import { firstName, formatMoney } from '@/utils/format';

function Greeting() {
  const { colors, spacing, radius } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const fees = useMyFees();
  const due = fees.data?.summary.due ?? 0;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <AppText variant="title" style={{ flex: 1 }}>
          {`Welcome Back,\n${firstName(user?.name)}! 👋`}
        </AppText>
        <Pressable
          onPress={() => router.push('/student/profile')}
          accessibilityRole="button"
          accessibilityLabel="My profile"
        >
          <Avatar name={user?.name} uri={user?.avatarUrl} size={46} />
        </Pressable>
      </View>
      {due > 0 ? (
        <Pressable
          onPress={() => router.push('/student/profile')}
          accessibilityRole="button"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: radius.md,
            backgroundColor: colors.warningSoft,
          }}
        >
          <Ionicons name="wallet-outline" size={20} color={colors.warning} />
          <AppText variant="label" color={colors.warning} style={{ flex: 1 }}>
            Fees due: {formatMoney(due)}
          </AppText>
          <Ionicons name="chevron-forward" size={18} color={colors.warning} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default function StudentHome() {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing}>
      <LessonFeed header={<Greeting />} showAttendance />
    </Screen>
  );
}
